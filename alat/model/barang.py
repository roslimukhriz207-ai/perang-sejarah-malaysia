"""Benda di sekitar balai: balak, tong, tunggul, kereta lembu, peti, tiang pagar dan tiang lampu. Setiap satu dalam failnya sendiri.

Asalnya di atas tanah, di pusat kotak pejalnya; bahagian yang panjang di sepanjang x (ukuran kotak daripada binaPerlindungan dalam enjin).
Peti dan tong tiada tulisan. Jalankan: python alat/model/barang.py [nama ...]
"""
import sys

import bpy  # noqa: F401
import numpy as np

import badan
from bangunan import GELAP, TUA
from tukang import ATAS, KAYU, MENTAH, Bina

X, Y, Z = np.eye(3)
POTONG = np.array([0.55, 0.42, 0.28, 1.0])               # kayu di hujung balak
HIJAU, KARAT = np.array([0.055, 0.075, 0.048]), 0.35


def balak():
    """Dua batang balak bertindih, 2.2 m, ditahan oleh pancang."""
    b = Bina(51)
    b.silinder('kulit', (-1.1, 0.335, 0.0), (1.1, 0.33, 0.01), 0.35, 0.325, 16, MENTAH, warna_hujung=POTONG, ruas=0.28, tak_rata=0.035)
    b.silinder('kulit', (-1.0, 0.945, -0.02), (1.02, 0.93, 0.03), 0.285, 0.30, 15, MENTAH * [0.9, 0.9, 0.9, 1], warna_hujung=POTONG, ruas=0.28, tak_rata=0.04)
    for x in (-0.72, 0.70):
        for s in (-1, 1):
            b.silinder('kulit', (x + s * 0.06, 0.0, s * 0.385), (x + s * 0.06, 0.98, s * 0.35), 0.04, 0.035, 6, MENTAH * [0.8, 0.8, 0.8, 1], warna_hujung=POTONG, hujung=(False, True), ruas=0.5)
    b.silinder('kulit', (0.35, 0.60, 0.28), (0.62, 0.86, 0.36), 0.05, 0.03, 6, MENTAH, warna_hujung=POTONG)     # pangkal dahan
    return b


def tong():
    """Tiga tong minyak dan sebatang kayu di atasnya."""
    b = Bina(52)
    for k, x in enumerate((-0.64, 0.0, 0.63)):
        z, r, h = b.r.uniform(-0.02, 0.02), 0.295, 0.885
        w = np.r_[HIJAU * b.r.uniform(0.8, 1.3) if k != 1 else [0.09, 0.055, 0.04], KARAT + 0.25 * (k == 1)]
        rusuk = [(0, 0.285), (0.012, 0.297), (0.022, 0.297), (0.032, 0.288), (0.31, 0.288), (0.325, 0.299), (0.345, 0.299), (0.36, 0.288), (0.64, 0.288), (0.655, 0.299), (0.675, 0.299), (0.69, 0.288), (0.966, 0.288), (0.976, 0.297), (0.99, 0.297), (1, 0.287)]
        b.silinder('besi', (x, 0, z), (x, h, z), r, r, 18, w, profil=rusuk, hujung=(False, False))
        t = np.linspace(0, 2 * np.pi, 19)[:-1]           # tutup, sedikit ke dalam
        P = np.r_[[(x, h - 0.018, z)], np.c_[x + 0.28 * np.cos(t), np.full(18, h - 0.018), z - 0.28 * np.sin(t)]]
        b.tambah('besi', P, Y, P[:, [0, 2]] / 2.7, [(0, i + 1, (i + 1) % 18 + 1) for i in range(18)], w)
        b.silinder('besi', (x + 0.17, h - 0.018, z + 0.05), (x + 0.17, h + 0.004, z + 0.05), 0.035, 0.03, 8, w)
    b.kayu((-0.93, 0.95, 0.02), (0.90, 0.95, -0.03), 0.24, 0.12, Z, TUA)
    b.kayu((-0.80, 1.065, -0.03), (0.72, 1.065, 0.03), 0.20, 0.10, Z, TUA * [0.8, 0.8, 0.8, 1])
    return b


def tunggul():
    """Tunggul pokok hutan yang besar dengan akar banir."""
    b = Bina(53)
    r = b.r
    n, ys = 26, np.array([0.0, 0.10, 0.25, 0.45, 0.75, 1.05, 1.27])
    s = np.linspace(0, 2 * np.pi, n + 1)
    banir = np.maximum(np.cos(s * 2.5 + 0.6), 0) ** 2 + 0.6 * np.maximum(np.cos(s * 1.5 + 2.2), 0) ** 3
    banir[-1] = banir[0] = (banir[0] + banir[-1]) / 2
    kasar = r.uniform(-0.012, 0.012, (len(ys), n + 1))
    kasar[:, -1] = kasar[:, 0]
    R = 0.43 + 0.02 * (1 - ys[:, None]) + banir[None] * 0.17 * np.exp(-ys[:, None] * 4.2) + kasar
    atas = np.zeros((len(ys), n + 1))
    atas[-1] = 0.05 * np.sin(s * 3 + 1) * (np.arange(n + 1) % 2 * 0.7 + 0.3)
    atas[-1, -1] = atas[-1, 0]
    P = np.stack([R * np.cos(s), ys[:, None] + atas, -R * np.sin(s)], -1)
    N = np.stack(np.broadcast_arrays(np.cos(s)[None], np.full(R.shape, 0.12), -np.sin(s)[None]), -1)
    uv = np.stack(np.broadcast_arrays(s[None] / (2 * np.pi) * 3, ys[:, None]), -1)
    m = n + 1
    i, j = np.meshgrid(np.arange(len(ys) - 1), np.arange(n), indexing='ij')
    k = (i * m + j).reshape(-1)
    b.tambah('kulit', P.reshape(-1, 3), (N / np.linalg.norm(N, axis=-1, keepdims=True)).reshape(-1, 3), uv.reshape(-1, 2), np.concatenate([np.stack([k, k + 1, k + m + 1], -1), np.stack([k, k + m + 1, k + m], -1)]), MENTAH)
    t = np.r_[[[0, 1.25, 0]], P[-1, :-1] * [1, 1, 1]]
    b.tambah('kulit', t, Y, t[:, [0, 2]], [(0, x + 1, (x + 1) % n + 1) for x in range(n)], POTONG)
    return b


def kereta():
    """Kereta lembu tanpa lembu: dua roda kayu berjejari, pagar sisi dan bom yang direbahkan ke tanah."""
    b = Bina(54)
    for s in (-1, 1):                                    # roda
        z, r = s * 0.70, 0.64
        for a in np.linspace(0, 2 * np.pi, 19)[:-1]:
            d = 2 * np.pi / 18
            p, q = (np.array([r * np.cos(v) * 0.95, 0.65 + r * np.sin(v) * 0.95, z]) for v in (a, a + d))
            b.kayu(p, q, 0.085, 0.075, Z, GELAP, ruas=2, hujung=False)
            p, q = (np.array([r * np.cos(v) * 1.012, 0.65 + r * np.sin(v) * 1.012, z]) for v in (a, a + d))
            b.kayu(p, q, 0.06, 0.012, Z, np.r_[[0.035, 0.028, 0.024], 1], ruas=2, hujung=False)     # tayar besi
        for a in np.linspace(0, 2 * np.pi, 13)[:-1] + 0.1:
            c = np.array([np.cos(a), np.sin(a), 0])
            b.kayu(np.array([0, 0.65, z]) + c * 0.08, np.array([0, 0.65, z]) + c * 0.58, 0.05, 0.035, Z, TUA, ruas=2, hujung=False)
        b.silinder('papan', (0, 0.65, z - 0.12), (0, 0.65, z + 0.09 * s + 0.03), 0.10, 0.085, 10, GELAP)
    b.kayu((0, 0.65, -0.72), (0, 0.65, 0.72), 0.10, 0.10, X, GELAP)
    for z in (-0.50, 0.50):                              # rangka dan bom
        b.kayu((-1.18, 0.76, z), (1.18, 0.76, z), 0.08, 0.10, Z, GELAP)
        b.kayu((1.10, 0.76, z), (2.25, 0.06, z * 0.75), 0.07, 0.08, Z, GELAP)
    b.kayu((2.18, 0.10, -0.55), (2.18, 0.10, 0.55), 0.09, 0.08, X, GELAP)
    for x in (-1.12, -0.4, 0.4, 1.12):
        b.kayu((x, 0.72, -0.60), (x, 0.72, 0.60), 0.07, 0.06, X, GELAP, ruas=2)
    for k, z in enumerate(np.linspace(-0.46, 0.46, 6)):  # lantai
        b.kayu((-1.17, 0.83, z), (1.17, 0.83, z), 0.172, 0.03, Z, TUA * np.r_[np.full(3, b.r.uniform(0.75, 1.05)), 1])
    for z in (-0.58, 0.58):                              # pagar sisi: tiang tegak dan dua palang
        for x in np.linspace(-1.12, 1.12, 9):
            b.kayu((x, 0.78, z), (x, 1.26, z * 1.06), 0.045, 0.035, X, TUA, ruas=2)
        for h in (1.02, 1.24):
            b.kayu((-1.18, h, z * (1 + (h - 0.78) * 0.12)), (1.18, h, z * (1 + (h - 0.78) * 0.12)), 0.06, 0.03, ATAS, TUA)
    for x in (-1.15, 1.13):
        for h in (0.95, 1.08, 1.21):
            b.kayu((x, h, -0.58), (x, h, 0.58), 0.09, 0.025, ATAS, TUA)
    for k in range(5):                                   # beberapa batang buluh dan guni kayu api di atasnya
        b.silinder('kulit', (-1.0 + 0.05 * k, 0.89 + 0.07 * (k % 2), -0.3 + 0.15 * k), (0.95 - 0.04 * k, 0.90 + 0.07 * (k % 2), -0.28 + 0.14 * k), 0.05, 0.04, 7, MENTAH, warna_hujung=POTONG, ruas=1)
    return b


def peti(buka=False):
    """Peti kayu 0.9 x 0.45 x 0.5 m dengan pemegang tali. buka: penutupnya disandarkan, isinya jerami dan kain."""
    b = Bina(56 if buka else 55)
    w, h, d, t = 0.90, 0.45, 0.50, 0.022
    c = np.r_[[0.115, 0.125, 0.070], 1.0] if not buka else np.r_[[0.20, 0.155, 0.085], 1.0]
    sisi = (((-w / 2, 0.03, d / 2), X, w), ((w / 2, 0.03, d / 2), -Z, d), ((w / 2, 0.03, -d / 2), -X, w), ((-w / 2, 0.03, -d / 2), Z, d))
    f = lambda u, v: np.stack([u / KAYU + 0.1, 0.3 - v / KAYU], -1)
    for o, U, l in sisi:
        N = np.cross(U, ATAS)
        b.petak('papan', o, U, Y, np.linspace(0, l, 5), np.linspace(0, h - 0.05, 4), f, c)
        if buka:
            b.petak('papan', np.array(o) + U * l - N * t, -U, Y, np.linspace(0, l, 3), (0.1, h - 0.05), f, c * [0.6, 0.6, 0.6, 1])
            b.kayu(np.array(o) + ATAS * (h - 0.05) - N * t / 2, np.array(o) + U * l + ATAS * (h - 0.05) - N * t / 2, t, 0.01, N, c)
    for x in (-w / 2 + 0.09, w / 2 - 0.09):              # bilah pengukuh
        for z in (-1, 1):
            b.kayu((x, 0.0, z * (d / 2 + 0.010)), (x, h - 0.03, z * (d / 2 + 0.010)), 0.07, 0.022, X, c * [0.85, 0.85, 0.85, 1], ruas=1)
        b.kayu((x, 0.015, -d / 2), (x, 0.015, d / 2), 0.07, 0.035, X, c, ruas=1)
    for s in (-1, 1):                                    # pemegang tali
        t_ = np.linspace(-1, 1, 7)
        p = np.c_[np.full(7, s * (w / 2 + 0.018)) + s * 0.03 * (1 - t_ ** 2), 0.29 - 0.075 * (1 - t_ ** 2), t_ * 0.10]
        for a, e in zip(p[:-1], p[1:]):
            b.kayu(a, e, 0.020, 0.020, None, np.array([1, 0.85, 0.6, 0]), ruas=1, hujung=False)
    if not buka:
        b.papan((-w / 2 - 0.01, h, d / 2 + 0.01), X, -Z, w + 0.02, d + 0.02, 0.025, c, langkah=0.25)
        for x in (-w / 2 + 0.09, w / 2 - 0.09):
            b.kayu((x, h + 0.008, -d / 2), (x, h + 0.008, d / 2), 0.07, 0.018, X, c * [0.85, 0.85, 0.85, 1], ruas=1)
    else:
        us, vs = np.linspace(0, w - 2 * t, 9), np.linspace(0, d - 2 * t, 6)      # jerami
        n0 = len(b.isi['papan']['titik'])
        b.petak('papan', (-w / 2 + t, 0.27, d / 2 - t), X, -Z, us, vs, lambda u, v: np.stack([u * 3, v * 3], -1), np.array([1.0, 0.9, 0.55, 0]))
        b.isi['papan']['titik'][n0][:, 1] += b.r.uniform(-0.03, 0.03, len(b.isi['papan']['titik'][n0]))
        b.papan((-w / 2, 0.03, -d / 2 - 0.30), X, np.array([0, 0.86, 0.51]), w, d, 0.022, c, langkah=0.25)
        b.papan((w / 2, 0.03, -d / 2 - 0.33), -X, np.array([0, 0.86, 0.51]), w, d, 0.004, c, langkah=0.25)
    return b


def tiang_pagar():
    """Tiang pagar kayu bulat 1.55 m, dengan pangkalnya di dalam tanah."""
    b = Bina(57)
    b.silinder('kulit', (0.0, -0.25, 0.0), (0.012, 1.50, -0.01), 0.055, 0.046, 8, MENTAH * [0.85, 0.85, 0.85, 1], warna_hujung=POTONG, hujung=(False, True), tak_rata=0.05, ruas=0.44)
    return b


def tiang_lampu():
    """Tiang kayu dengan tudung besi biasa. Mentolnya di (0, 3.3, 0) dan dilukis oleh permainan."""
    b = Bina(58)
    b.silinder('papan', (0, -0.1, 0.0), (0, 3.55, 0.0), 0.075, 0.055, 9, GELAP, hujung=(False, True), tak_rata=0.02)
    b.kayu((0, 3.48, 0), (0.42, 3.48, 0), 0.05, 0.05, ATAS, GELAP)
    b.kayu((0, 3.18, 0), (0.30, 3.46, 0), 0.04, 0.035, ATAS, GELAP)
    w = np.array([0.10, 0.13, 0.11, 0.25])
    b.silinder('besi', (0.36, 3.32, 0), (0.36, 3.44, 0), 0, 0, 16, w, profil=[(0, 0.185), (0.15, 0.180), (0.6, 0.085), (0.85, 0.045), (1, 0.04)], hujung=(False, True))
    b.silinder('besi', (0.36, 3.43, 0), (0.36, 3.325, 0), 0, 0, 16, np.array([0.5, 0.5, 0.45, 0.05]), profil=[(0, 0.035), (0.4, 0.08), (0.85, 0.176), (1, 0.183)], hujung=(True, False))
    s = b.isi['besi']                                    # bahagian dalam tudung menghadap ke bawah
    s['normal'][-2] *= -1
    s['muka'][-2] = s['muka'][-2][:, ::-1]
    b.silinder('besi', (0.36, 3.44, 0), (0.36, 3.50, 0), 0.02, 0.02, 6, w)
    return b


def tiang_pelita():
    """Tiang rendah di tangga balai. Pelita tangan tergantung pada cangkuknya; nyalanya di (0.30, 2.13, 0)."""
    b = Bina(59)
    b.silinder('papan', (0, -0.1, 0.0), (0, 2.52, 0.0), 0.060, 0.050, 9, GELAP, hujung=(False, True), tak_rata=0.02)
    b.kayu((-0.05, 2.42, 0), (0.36, 2.42, 0), 0.045, 0.045, ATAS, GELAP)
    b.kayu((0, 2.16, 0), (0.22, 2.41, 0), 0.035, 0.03, ATAS, GELAP)
    w = np.array([0.10, 0.10, 0.10, 0.4])
    b.silinder('besi', (0.30, 2.40, 0), (0.30, 2.325, 0), 0.006, 0.006, 6, w)
    b.silinder('besi', (0.30, 2.327, 0), (0.30, 2.303, 0.014), 0.006, 0.005, 6, w)
    return b


SEMUA = {'balak': balak, 'tong': tong, 'tunggul': tunggul, 'kereta': kereta, 'peti': peti, 'peti_sten': lambda: peti(True), 'tiang_pagar': tiang_pagar, 'tiang_lampu': tiang_lampu, 'tiang_pelita': tiang_pelita}
if __name__ == '__main__':
    for nama in sys.argv[1:] or SEMUA:
        m = SEMUA[nama]()
        m.bayang(24, 0.7)
        m.tulis(badan.KERJA.parent / f'{nama}.glb', nama)
