"""Berek, dapur, pejabat ketua kampung, rumah kampung dan rumah jauh di Bukit Kepong.

Berek ialah barisan rendah enam bilik di atas tiang, dengan serambi dan tiga tangga menghadap balai (docs/rujukan/bukit-kepong.md, peta C).
Rupa kayunya, atap daun dan semua ukuran selain itu ialah anggaran kami. Rumah dan pejabat dibina menghadap +z, kemudian diputar oleh misi.
Jalankan: python alat/model/bangunan.py [nama ...]
"""
import sys

import bpy  # noqa: F401
import numpy as np

import badan
from tukang import ATAS, BARIS, BATU, KAYU, MENTAH, Bina

X, Y, Z = np.eye(3)
TUA = np.array([0.92, 0.84, 0.74, 0.0])                # papan lama tanpa cat
GELAP = np.array([0.62, 0.52, 0.44, 0.0])              # tiang dan rasuk
TANAH = np.array([0.42, 0.22, 0.13, 0.0])              # tanah liat yang dipijak
papan_datar = lambda u, v: np.stack([u / KAYU, 0.1 - v / KAYU], -1)
papan_tegak = lambda u, v: np.stack([v / KAYU, u / KAYU + 0.2], -1)


def alas(b, x, z, tinggi, r=0.085):
    """Tiang kayu bulat di atas batu pelapik."""
    b._prisma(x, z, -0.05, 0.14 + b.r.uniform(-0.02, 0.02), 0.17, 0.03, BATU * np.r_[np.full(3, b.r.uniform(0.6, 0.85)), 1], atas=True)
    b.silinder('papan', (x, 0.12, z), (x, tinggi, z), r * 1.08, r, 8, GELAP, hujung=(False, False), tak_rata=0.03, ruas=0.5)


def lantai(b, x0, x1, z0, z1, y, tebal=0.05, sepanjang=X):
    """Papan lantai, dilihat dari atas, dari tepi dan dari bawah."""
    lx, lz = x1 - x0, z1 - z0
    if sepanjang is X:
        b.papan((x0, y, z1), X, -Z, lx, lz, tebal, TUA)
    else:
        b.papan((x0, y, z0), Z, X, lz, lx, tebal, TUA)


def tangga(b, x, z, y, arah, lebar=0.95, langkah=0.16, anak=4, warna=TUA, tebal=0.04):
    """Tangga kayu dari lantai setinggi y ke tanah. (x, z): pusat tepi lantai; arah: arah turun mendatar."""
    arah = np.asarray(arah, float)
    U, naik = np.cross(ATAS, arah), y / (anak + 1)
    p = np.array([x, 0, z])
    for k in range(1, anak + 1):
        o = p + arah * (langkah * (k - 0.5) + 0.02) + ATAS * (y - naik * k - tebal / 2)
        b.kayu(o - U * lebar / 2, o + U * lebar / 2, langkah + 0.07, tebal, arah, warna)
    for s in (-1, 1):
        q = p + U * s * (lebar / 2 + 0.02)
        b.kayu(q + ATAS * (y - 0.10), q + arah * (langkah * (anak + 0.55)) + ATAS * 0.02, 0.045, 0.17, U, GELAP)


def tebar(b, x, z0, z1, y, tinggi, puncak_z, arah, warna):
    """Dinding tebar layar berbentuk tiga segi pada satah x, menghadap arah (+1 timur, -1 barat)."""
    l = z1 - z0
    had = lambda u: max(0.0, tinggi * min((u) / (puncak_z - z0), (l - u) / (z1 - puncak_z)))
    us = np.unique(np.r_[np.linspace(0, l, 15), puncak_z - z0])
    if arah > 0:                                       # -Z x Y = X
        b.petak('papan', (x, y, z1), -Z, Y, us, np.linspace(0, tinggi, 5), papan_tegak, warna, atas=lambda u: had(l - u))
    else:
        b.petak('papan', (x, y, z0), Z, Y, us, np.linspace(0, tinggi, 5), papan_tegak, warna, atas=had)


def bumbung_pelana(b, x0, x1, z0, z1, cucur, puncak, puncak_z=0.0, julur=0.45, jenis='atap', kasau=True, karat=0.3, kasar=False):
    """Bumbung dua lereng dengan rabung sepanjang x. z0 dan z1 ialah hujung cucur."""
    a0, a1 = x0 - julur, x1 + julur
    normal = []
    for U, asal, luar, lari in ((X, (a0, cucur, z1), Z, z1 - puncak_z), (-X, (a1, cucur, z0), -Z, puncak_z - z0)):
        n = -luar * lari + ATAS * (puncak - cucur)
        L = np.linalg.norm(n)
        n = n / L
        if jenis == 'atap':
            b.atap(asal, U, n, a1 - a0, L, **(dict(baris=0.5, langkah=0.55) if kasar else {}))
        else:
            b.lereng(asal, U, n, a1 - a0, L, karat=karat)
        normal.append(np.cross(U, n))
        if kasau:
            for u in np.arange(0.2, a1 - a0, 0.95):
                p = np.array(asal) + U * u - normal[-1] * 0.05
                b.kayu(p + n * 0.05, p + n * (L - 0.05), 0.05, 0.07, U, GELAP, ruas=1.6, hujung=False)
    (b.perabung if jenis == 'atap' else b.rabung)((a0, puncak + 0.01, puncak_z), (a1, puncak + 0.01, puncak_z), normal[0], normal[1])
    for x in (a0 + 0.03, a1 - 0.03):                   # papan pemeleh di hujung bumbung
        for zc in (z0, z1):
            b.kayu((x, cucur - 0.05, zc), (x, puncak - 0.05, puncak_z), 0.03, 0.14, X, GELAP)
    return normal


# ---------- berek ----------
def berek():
    b = Bina(31)
    W, D, L, DIND, SERAMBI = 16.0, 4.1, 1.0, 2.4, 1.15
    x0, x1, z0, z1, zd = -W / 2, W / 2, -D / 2, D / 2, -D / 2 + SERAMBI
    petak = np.linspace(x0, x1, 7)
    cucur, puncak, julur = 3.05, 4.86, 0.50
    kecur = (puncak - cucur) / (D / 2 + julur)
    for x in petak:
        x = np.clip(x, x0 + 0.1, x1 - 0.1)
        for z in (zd, z1 - 0.1):
            alas(b, x, z, L - 0.05)
        alas(b, x, z0 + 0.09, cucur + (julur + 0.09) * kecur - 0.06, 0.07)      # tiang serambi hingga ke bumbung
    for z in (z0 + 0.09, zd, z1 - 0.1):
        b.kayu((x0, L - 0.14, z), (x1, L - 0.14, z), 0.10, 0.16, Z, GELAP)
    b.kayu((x0, cucur + (julur + 0.09) * kecur - 0.10, z0 + 0.09), (x1, cucur + (julur + 0.09) * kecur - 0.10, z0 + 0.09), 0.08, 0.12, Z, GELAP)
    for x in np.arange(x0 + 0.3, x1, 0.8):
        b.kayu((x, L - 0.08, z0), (x, L - 0.08, z1), 0.06, 0.08, X, GELAP, ruas=2, hujung=False)
    lantai(b, x0, x1, z0, zd, L, sepanjang=X)
    b.petak('papan', (x0, L - 0.05, z0), X, Z, np.linspace(0, W, 9), np.linspace(0, D, 4), papan_datar, TUA * [0.6, 0.6, 0.6, 1])
    lebar = W / 6
    atas = 3.45                                         # dinding bahagian utara dan sekatan
    # dinding utara: pintu dan tingkap kecil bagi setiap bilik; dinding selatan: satu tingkap
    pintu, tl = [], []
    for k in range(6):
        c = k * lebar
        balik = k % 2                                   # pintu bilik berpasangan di sebelah tangga
        pintu.append((c + (0.28 if balik else lebar - 1.10), c + (1.10 if balik else lebar - 0.28), 0.0, 1.92))
        tl.append((c + (lebar - 0.95 if balik else 0.35), c + (lebar - 0.35 if balik else 0.95), 0.95, 1.75))
    # dinding utara menghadap -z: U = -X, jadi u diukur dari timur
    ke_timur = lambda q: (W - q[1], W - q[0], q[2], q[3])
    b.dinding((x1, L, zd), -X, W, atas - L, TUA, [ke_timur(q) for q in pintu + tl], baring=False)
    sel = [(c * lebar + lebar / 2 - 0.45, c * lebar + lebar / 2 + 0.45, 0.85, 1.80) for c in range(6)]
    b.dinding((x0, L, z1), X, W, cucur + julur * kecur - L, TUA, sel, baring=False)
    r = np.random.default_rng(9)
    for q in tl:
        b.tingkap((x1, L, zd), -X, *ke_timur(q), GELAP, [(0, 0), (150, 158), (40, 34)][r.integers(3)], jeriji=3)
    for q in sel:
        b.tingkap((x0, L, z1), X, *q, GELAP, [(0, 0), (0, 0), (150, 158), (35, 30)][r.integers(4)], jeriji=3)
    for k, (u0, u1, _, v1) in enumerate(pintu):
        for u in (u0 - 0.04, u1 + 0.04):
            b.kayu((x0 + u, L, zd - 0.01), (x0 + u, L + v1 + 0.04, zd - 0.01), 0.08, 0.12, X, GELAP)
        b.kayu((x0 + u0 - 0.1, L + v1 + 0.05, zd - 0.01), (x0 + u1 + 0.1, L + v1 + 0.05, zd - 0.01), 0.09, 0.13, ATAS, GELAP)
        s, e = (1, u0) if k % 2 else (-1, u1)
        a = np.radians([100, 78, 112, 95, 84, 105][k])  # daun pintu terbuka ke dalam bilik
        b.daun((x0 + e, L + 0.02, zd + 0.05), X * s * np.cos(a) + Z * np.sin(a), 0.80, v1 - 0.05, GELAP)
    for x, arah in ((x0, -1), (x1, 1)):                 # dinding hujung dan tebar layar
        y1 = cucur + julur * kecur
        b.dinding((x, L, z1) if arah > 0 else (x, L, zd), -Z if arah > 0 else Z, z1 - zd, y1 - L, TUA, baring=False)
        tebar(b, x, z0, z1, y1, (D / 2) * kecur - 0.03, 0.0, arah, TUA)
        for z in (zd, z1):
            b.kayu((x, L, z), (x, y1, z), 0.12, 0.12, X, GELAP)
    lampu = {0: 1, 1: 0, 2: 1, 3: 1, 4: 0, 5: 1}
    for k in range(6):
        a, c = x0 + k * lebar + 0.03, x0 + (k + 1) * lebar - 0.03
        katil = (a + 0.05, a + 0.95, L, L + 0.42, z1 - 2.0, z1 - 0.08, 0.6) if k % 2 == 0 else (c - 0.95, c - 0.05, L, L + 0.42, z1 - 2.0, z1 - 0.08, 0.6)
        almari = (c - 0.55, c - 0.03, L, L + 1.45, z1 - 0.55, z1 - 0.06, 0.5) if k % 2 == 0 else (a + 0.03, a + 0.55, L, L + 1.45, z1 - 0.55, z1 - 0.06, 0.5)
        b.bilik(a, c, L + 0.01, atas - 0.12, zd + 0.05, z1 - 0.05, [((a + c) / 2, L + 1.75, 0.8)] if lampu[k] else [], perabot=[katil, almari])
    bumbung_pelana(b, x0, x1, z0 - julur, z1 + julur, cucur, puncak)
    for x in (-2 * lebar, 0.0, 2 * lebar):
        tangga(b, x, z0, L, -Z)
    # selusur serambi di antara tangga
    buka = [(x - 0.55, x + 0.55) for x in (-2 * lebar, 0.0, 2 * lebar)]
    sudut = [x0 + 0.1, *[q for p in buka for q in p], x1 - 0.1]
    for p, q in zip(sudut[::2], sudut[1::2]):
        for h in (0.42, 0.82):
            b.kayu((p, L + h, z0 + 0.09), (q, L + h, z0 + 0.09), 0.045, 0.08, Z, GELAP)
        for x in np.linspace(p, q, max(2, int((q - p) / 1.3) + 1)):
            b.kayu((x, L, z0 + 0.09), (x, L + 0.84, z0 + 0.09), 0.06, 0.06, X, GELAP, ruas=2)
    return b


# ---------- dapur ----------
def dapur():
    """Dapur berasingan di atas tanah: tiga petak, terbuka ke arah berek, dengan dapur kayu api."""
    b = Bina(32)
    W, D = 11.0, 2.4
    x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2
    b._prisma(0, 0, -0.05, 0.0, 0.01, 0.002, TANAH)
    b.petak('batu', (x0, 0.12, z1), X, -Z, np.linspace(0, W, 23), np.linspace(0, D, 6), lambda u, v: np.stack([u, v], -1), TANAH)
    for o, U, l in (((x0, 0, z1), X, W), ((x1, 0, z0), -X, W), ((x1, 0, z1), -Z, D), ((x0, 0, z0), Z, D)):
        b.petak('batu', o, U, Y, np.linspace(0, l, max(2, int(l))), (-0.05, 0.12), lambda u, v: np.stack([u, v], -1), TANAH)
    petak = np.linspace(x0 + 0.08, x1 - 0.08, 4)
    for x in petak:
        for z, h in ((z0 + 0.1, 2.15), (z1 - 0.1, 2.15)):
            b.silinder('papan', (x, 0.0, z), (x, h, z), 0.07, 0.06, 8, GELAP, hujung=(False, False), tak_rata=0.03)
    for z in (z0 + 0.1, z1 - 0.1):
        b.kayu((x0 - 0.2, 2.17, z), (x1 + 0.2, 2.17, z), 0.08, 0.10, Z, GELAP)
    f = [(1.0 + k * W / 3, 1.0 + k * W / 3 + 0.9, 0.95, 1.55) for k in range(3)]
    b.dinding((x0, 0.12, z1), X, W, 2.0, TUA, f, baring=False)
    b.petak('papan', (x1, 0.12, z1 - 0.03), -X, Y, np.unique(np.r_[np.linspace(0, W, 15), [W - q for p in f for q in p[:2]]]), [0, 0.95, 1.55, 2.0], papan_tegak, TUA * [0.6, 0.6, 0.6, 1], [(W - p[1], W - p[0], p[2], p[3]) for p in f])
    for x, arah in ((x0, -1), (x1, 1), (petak[1], 0), (petak[2], 0)):
        for s in ((arah,) if arah else (1, -1)):
            b.dinding((x + 0.012 * s, 0.12, z1) if s > 0 else (x + 0.012 * s, 0.12, z0), -Z if s > 0 else Z, D, 1.25 if arah else 1.05, TUA, baring=False)
        if arah:
            b.dinding((x - 0.012 * arah, 0.12, z0) if arah > 0 else (x - 0.012 * arah, 0.12, z1), Z if arah > 0 else -Z, D, 1.25, TUA * [0.7, 0.7, 0.7, 1], baring=False)
    # hadapan: dinding separuh di setiap petak, dengan pintu separuh yang tertutup
    for k in range(3):
        a, c, t = petak[k] + 0.05, petak[k + 1] - 0.05, 0.92
        p0, p1 = a + 0.45, a + 1.25
        for u0, u1 in ((a, p0), (p1, c)):
            b.dinding((u1, 0.12, z0 + 0.10), -X, u1 - u0, t - 0.12, TUA, baring=False)
            b.dinding((u0, 0.12, z0 + 0.12), X, u1 - u0, t - 0.12, TUA * [0.7, 0.7, 0.7, 1], baring=False)
            b.kayu((u0, t, z0 + 0.11), (u1, t, z0 + 0.11), 0.05, 0.08, ATAS, GELAP)
        for x in (p0, p1):
            b.kayu((x, 0.12, z0 + 0.11), (x, t + 0.03, z0 + 0.11), 0.08, 0.08, X, GELAP, ruas=2)
        n = 5
        for i in range(n):
            x = p0 + 0.05 + (i + 0.5) * (p1 - p0 - 0.10) / n
            b.kayu((x, 0.17, z0 + 0.09), (x, t - 0.04 + 0.02 * (i % 2), z0 + 0.09), (p1 - p0 - 0.10) / n - 0.006, 0.022, X, MENTAH * [0.8, 0.8, 0.8, 1], ruas=2)
        for y in (0.32, 0.72):
            b.kayu((p0 + 0.05, y, z0 + 0.12), (p1 - 0.05, y, z0 + 0.12), 0.07, 0.025, ATAS, GELAP, ruas=1)
    r = np.random.default_rng(4)
    for k in range(3):                                 # dapur kayu api di atas para, tungku tiga batu, periuk dan kayu api
        c = (petak[k] + petak[k + 1]) / 2 + 0.75
        for sx in (-0.5, 0.5):
            for z in (z1 - 0.75, z1 - 0.18):
                b.kayu((c + sx, 0.12, z), (c + sx, 0.70, z), 0.07, 0.07, X, GELAP, ruas=2)
        b.papan((c - 0.6, 0.76, z1 - 0.10), X, -Z, 1.2, 0.75, 0.06, GELAP)
        b._prisma(c, z1 - 0.46, 0.76, 0.86, 0.30, 0.03, TANAH * [0.6, 0.6, 0.6, 1], atas=True)
        for a in range(3):
            s = np.array([c + 0.12 * np.cos(a * 2.09), 0.86, z1 - 0.46 + 0.12 * np.sin(a * 2.09)])
            b.silinder('besi', s, s + ATAS * 0.12, 0.055, 0.045, 6, np.array([0.12, 0.10, 0.09, 0.0]), tak_rata=0.1)
        b.silinder('besi', (c, 0.97, z1 - 0.46), (c, 1.20, z1 - 0.46), 0, 0, 12, np.array([0.02, 0.018, 0.017, 0.1]), profil=[(0, 0.02), (0.06, 0.11), (0.45, 0.155), (0.8, 0.13), (0.88, 0.115), (1, 0.14)])
        for a in range(7):
            y, z = 0.17 + 0.075 * (a // 3), z1 - 0.70 + 0.16 * (a % 3) + 0.04 * (a // 3)
            b.silinder('kulit', (c - 0.42 + r.uniform(-0.05, 0.05), y, z), (c + 0.40 + r.uniform(-0.06, 0.06), y, z), 0.042, 0.038, 6, MENTAH, warna_hujung=np.array([1, 1, 1, 1.0]), ruas=2)
        q = petak[k] + 0.35                            # tempayan air
        b.silinder('besi', (q, 0.12, z1 - 0.35), (q, 0.72, z1 - 0.35), 0, 0, 14, np.array([0.16, 0.075, 0.045, 0.0]), profil=[(0, 0.12), (0.25, 0.21), (0.55, 0.25), (0.82, 0.20), (0.92, 0.15), (1, 0.18)])
    bumbung_pelana(b, x0, x1, z0 - 0.40, z1 + 0.35, 2.02, 2.92, 0.0, julur=0.35)
    for x, arah in ((x0 - 0.02, -1), (x1 + 0.02, 1)):
        tebar(b, x, z0, z1, 2.2, 0.66, 0.0, arah, TUA)
    return b


# ---------- rumah kampung dan pejabat ----------
def rumah(pejabat=False):
    """Rumah 6 x 6 m di atas tiang, menghadap +z, dengan serambi berbumbung dan tangga di tengahnya."""
    b = Bina(34 if pejabat else 33)
    L, DIND, W = 1.5, 2.3, 6.0
    x0, x1, z0, zd, z1 = -3.0, 3.0, -3.0, 1.35, 3.0      # zd: dinding hadapan; di hadapannya serambi
    cat = np.r_[[0.19, 0.27, 0.22], 1.0] if pejabat else GELAP
    dind = np.r_[[0.42, 0.40, 0.30], 1.0] if pejabat else TUA
    for x in (x0 + 0.12, -1.0, 1.0, x1 - 0.12):
        for z in (z0 + 0.12, -0.9, zd, z1 - 0.12):
            alas(b, x, z, L - 0.06, 0.095)
    for z in (z0 + 0.12, -0.9, zd):
        b.kayu((x0, L - 0.15, z), (x1, L - 0.15, z), 0.11, 0.17, Z, GELAP)
    for p, q in ((x0, -0.62), (0.62, x1)):
        b.kayu((p, L - 0.15, z1 - 0.12), (q, L - 0.15, z1 - 0.12), 0.11, 0.17, Z, GELAP)
    for x in np.arange(x0 + 0.25, x1, 0.7):
        b.kayu((x, L - 0.08, z0), (x, L - 0.08, z1 if abs(x) > 0.62 else zd), 0.06, 0.08, X, GELAP, ruas=2, hujung=False)
    b.petak('papan', (x0, L - 0.05, z0), X, Z, np.linspace(0, W, 7), np.linspace(0, zd - z0, 5), papan_datar, TUA * [0.6, 0.6, 0.6, 1])
    for p, q in ((x0, -0.60), (0.60, x1)):               # lantai serambi di kiri dan kanan tangga
        lantai(b, p, q, zd, z1, L)
    lantai(b, -0.60, 0.60, zd, zd + 0.42, L)
    tangga(b, 0.0, zd + 0.42, L, Z, lebar=1.06, langkah=0.21, anak=6)
    # dinding
    tks = (0.85, 1.75)
    depan = [(0.65, 1.55, *tks), (2.52, 3.48, 0.0, 1.95), (4.45, 5.35, *tks)]
    sisi = [(0.7, 1.55, *tks), (2.75, 3.6, *tks)]
    blkg = [(1.0, 1.9, *tks), (4.1, 5.0, *tks)]
    r = np.random.default_rng(12 + pejabat)
    kedalaman = zd - z0
    for asal, U, l, lb in (((x0, L, zd), X, W, depan), ((x1, L, zd), -Z, kedalaman, sisi), ((x1, L, z0), -X, W, blkg), ((x0, L, z0), Z, kedalaman, sisi)):
        b.dinding(asal, U, l, DIND, dind, lb, baring=pejabat)
        o, N = np.array(asal, float), np.cross(U, ATAS)
        for u in (0.0, l):
            b.kayu(o + U * u, o + U * u + ATAS * DIND, 0.13, 0.13, U, cat)
        b.kayu(o + ATAS * (DIND - 0.06) + N * 0.01, o + U * l + ATAS * (DIND - 0.06) + N * 0.01, 0.12, 0.05, ATAS, cat)
        for q in lb:
            if q[2] > 0:
                b.tingkap(asal, U, *q, cat, [(0, 0), (140, 155), (35, 28), (150, 160)][r.integers(4)], jeriji=3)
    for u in (2.48, 3.52):
        b.kayu((x0 + u, L, zd + 0.01), (x0 + u, L + 2.0, zd + 0.01), 0.08, 0.12, X, cat)
    b.kayu((x0 + 2.4, L + 2.0, zd + 0.01), (x0 + 3.6, L + 2.0, zd + 0.01), 0.09, 0.13, ATAS, cat)
    b.daun((x0 + 2.53, L + 0.02, zd - 0.05), X * np.cos(1.75) - Z * np.sin(1.75), 0.47, 1.9, cat)
    b.daun((x0 + 3.47, L + 0.02, zd - 0.05), -X * np.cos(0.25) - Z * np.sin(0.25), 0.47, 1.9, cat)
    perabot = [(-2.6, -1.4, L, L + 0.75, -2.0, -1.3, 0.7), (-0.3, 0.6, L, L + 1.6, -2.8, -2.4, 0.5), (1.6, 2.8, L, L + 0.45, -2.6, -0.8, 0.6)]
    b.bilik(x0 + 0.05, x1 - 0.05, L + 0.01, L + DIND - 0.05, z0 + 0.05, zd - 0.05, [(-0.9, L + 1.7, -0.7)], perabot=perabot)
    # bumbung induk dan bumbung serambi yang lebih rendah
    cucur, puncak, zp = L + DIND - 0.30, 5.72, (z0 + zd) / 2
    jenis = 'zink' if pejabat else 'atap'
    bumbung_pelana(b, x0, x1, z0 - 0.5, zd + 0.5, cucur, puncak, zp, 0.5, jenis, karat=0.42)
    lari = (zd + 0.5 - zp)
    naik_dinding = cucur + 0.5 * (puncak - cucur) / lari
    for x, arah in ((x0, -1), (x1, 1)):
        tebar(b, x, z0, zd, L + DIND, (puncak - naik_dinding) - (L + DIND - naik_dinding) - 0.03, zp, arah, dind)
    n = np.array([0, 0.36, -1.0]) / np.hypot(0.36, 1)
    asal = np.array([x0 - 0.3, 3.02, z1 + 0.42])
    panjang = (z1 + 0.42 - zd + 0.02) / -n[2]
    if pejabat:
        b.lereng(asal, X, n, W + 0.6, panjang, karat=0.45)
    else:
        b.atap(asal, X, n, W + 0.6, panjang)
    for u in np.arange(0.25, W + 0.6, 0.95):
        p = asal + X * u - np.cross(X, n) * 0.05
        b.kayu(p + n * 0.05, p + n * panjang, 0.05, 0.07, X, GELAP, ruas=2, hujung=False)
    for x in (x0 + 0.12, -0.72, 0.72, x1 - 0.12):
        b.kayu((x, L - 0.02, z1 - 0.12), (x, 3.12, z1 - 0.12), 0.10, 0.10, X, cat)
    b.kayu((x0 - 0.2, 3.10, z1 - 0.12), (x1 + 0.2, 3.10, z1 - 0.12), 0.09, 0.11, Z, cat)
    # selusur
    for p, q in ((x0 + 0.12, -0.72), (0.72, x1 - 0.12)):
        for h in (0.08, 0.80):
            b.kayu((p, L + h, z1 - 0.12), (q, L + h, z1 - 0.12), 0.045, 0.08, Z, cat)
        for x in np.arange(p + 0.2, q, 0.2):
            b.kayu((x, L + 0.08, z1 - 0.12), (x, L + 0.80, z1 - 0.12), 0.065, 0.022, X, cat, ruas=2, hujung=False)
    for x, s in ((x0 + 0.12, -1), (x1 - 0.12, 1)):
        for h in (0.08, 0.80):
            b.kayu((x, L + h, zd), (x, L + h, z1 - 0.12), 0.045, 0.08, X, cat)
        for z in np.arange(zd + 0.2, z1 - 0.2, 0.2):
            b.kayu((x, L + 0.08, z), (x, L + 0.80, z), 0.022, 0.065, X, cat, ruas=2, hujung=False)
    return b


def rumah_jauh():
    """Rumah ringkas untuk kejauhan: bumbung, dinding, tiang dan dua tingkap yang menyala."""
    b = Bina(35)
    L, x0, x1, z0, z1 = 1.4, -3.2, 3.2, -2.4, 2.4
    for x in (x0 + 0.1, 0, x1 - 0.1):
        for z in (z0 + 0.1, z1 - 0.1):
            b.kayu((x, 0, z), (x, L, z), 0.16, 0.16, X, GELAP, ruas=2, hujung=False)
    b.petak('papan', (x0, L, z0), X, Z, (0, 6.4), (0, 4.8), papan_datar, TUA * [0.6, 0.6, 0.6, 1])
    for asal, U, l in (((x0, L, z1), X, 6.4), ((x1, L, z1), -Z, 4.8), ((x1, L, z0), -X, 6.4), ((x0, L, z0), Z, 4.8)):
        lb = [(l * 0.25 - 0.4, l * 0.25 + 0.4, 0.8, 1.6), (l * 0.72 - 0.4, l * 0.72 + 0.4, 0.8, 1.6)]
        b.petak('papan', asal, U, Y, np.unique(np.r_[0, l, [q for w in lb for q in w[:2]]]), [0, 0.8, 1.6, 2.2], papan_tegak, TUA, lb)
    b.bilik(x0 + 0.05, x1 - 0.05, L, L + 2.15, z0 + 0.05, z1 - 0.05, [(1.2, L + 1.6, 0.3)])
    bumbung_pelana(b, x0, x1, z0 - 0.55, z1 + 0.55, 3.25, 5.5, 0.0, 0.5, kasau=False, kasar=True)
    for x, arah in ((x0, -1), (x1, 1)):
        tebar(b, x, z0, z1, 3.6, 1.8, 0.0, arah, TUA)
    return b


SEMUA = {'berek': berek, 'dapur': dapur, 'rumah': rumah, 'pejabat': lambda: rumah(True), 'rumah_jauh': rumah_jauh}
if __name__ == '__main__':
    for nama in sys.argv[1:] or SEMUA:
        m = SEMUA[nama]()
        m.bayang(28 if nama != 'rumah_jauh' else 16)
        m.tulis(badan.KERJA.parent / f'{nama}.glb', nama)
