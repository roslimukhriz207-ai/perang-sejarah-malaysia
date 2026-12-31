"""Jeti, sampan dan bot polis di Sungai Muar.

Sumber hanya menyebut bahawa jeti dan bot itu ada; rupanya anggaran kami, dan bot itu sengaja dibuat biasa tanpa tanda atau nombor.
Sampan mengikut ukuran sampan lama enjin (binaSampan), kerana orang kampung duduk di atas papannya.
Jalankan: python alat/model/sungai.py [nama ...]
"""
import sys

import bpy  # noqa: F401
import numpy as np

import badan
from bangunan import GELAP, TUA
from tukang import ATAS, KAYU, MENTAH, Bina, satuan

X, Y, Z = np.eye(3)
CAT = np.r_[[0.34, 0.37, 0.35], 1.0]          # kelabu pucat
CAT_BAWAH = np.r_[[0.060, 0.028, 0.022], 1.0]  # bahagian di bawah garis air
KANVAS = np.array([0.30, 0.27, 0.18, 0.0])


def jeti():
    """Titian papan di atas cerucuk. Asal: pusatnya; y ialah ketinggian dunia, z ke darat."""
    b = Bina(41)
    W, D, y = 2.2, 9.0, -0.125
    z = -D / 2
    while z < D / 2 - 0.05:                            # papan melintang, satu dua sudah hilang dan beberapa sudah senget
        l = b.r.uniform(0.15, 0.19)
        if not (-2.35 < z < -2.2):
            e = b.r.uniform(-0.05, 0.05, 2)
            b.kayu((-W / 2 + e[0], y - 0.025 + b.r.uniform(-0.006, 0.006), z + l / 2), (W / 2 + e[1], y - 0.025 + b.r.uniform(-0.006, 0.006), z + l / 2 + b.r.uniform(-0.01, 0.01)), l - 0.012, 0.05, Z, TUA * np.r_[np.full(3, b.r.uniform(0.75, 1.05)), 1], ruas=1.2)
        z += l
    for x in (-0.85, 0, 0.85):
        b.kayu((x, y - 0.14, -D / 2), (x, y - 0.14, D / 2), 0.12, 0.17, X, GELAP)
    for k, z in enumerate(np.linspace(-D / 2 + 0.25, D / 2 - 0.9, 4)):
        for s in (-1, 1):
            tinggi = 0.62 if k in (0, 2) else y - 0.02
            b.silinder('papan', (s * 1.0 + b.r.uniform(-0.03, 0.03), -2.9, z), (s * 1.0, tinggi, z), 0.115, 0.10, 9, GELAP, hujung=(False, True), tak_rata=0.05, ruas=0.5)
        b.kayu((-1.05, y - 0.28, z + 0.1), (1.05, y - 0.28, z + 0.1), 0.15, 0.09, ATAS, GELAP)
        b.kayu((-1.0, -1.35, z - 0.1), (1.0, y - 0.35, z - 0.1), 0.10, 0.04, ATAS, GELAP)
    # tangga kecil turun ke bot
    for s in (-0.2, 0.2):
        b.kayu((1.16, -1.6, -1.2 + s), (1.16, y + 0.02, -1.2 + s), 0.05, 0.08, Z, GELAP)
    for q in np.arange(-1.35, y, 0.28):
        b.kayu((1.17, q, -1.42), (1.17, q, -0.98), 0.05, 0.035, X, TUA, ruas=1)
    return b


def lambung(b, z0, z1, separuh, atas, bawah, sudut, warna, tebal, n=26, m=9):
    """Badan perahu: keratan bertukar mengikut t (-1 di buritan, 1 di haluan). Permukaan luar dan dalam."""
    ts, a = np.linspace(-1, 1, n), np.linspace(-1, 1, 2 * m + 1)
    for dalam in (False, True):
        P = np.empty((n, len(a), 3))
        for i, t in enumerate(ts):
            h, u, k = separuh(t) - (tebal if dalam else 0), atas(t), bawah(t) + (tebal if dalam else 0)
            h = max(h, 0.004)
            sx, cy = sudut(np.abs(a))
            P[i] = np.c_[np.sign(a) * h * sx, u - (u - k) * cy, np.full(len(a), z0 + (z1 - z0) * (t + 1) / 2)]
        du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
        N = np.cross(dv, du)
        N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
        if (N[n // 2, m] @ Y > 0) != dalam:
            N = -N
        jarak = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[n // 2], axis=0), axis=1))])
        uv = np.stack(np.broadcast_arrays(P[..., 2] / KAYU, jarak[None] / KAYU), -1)
        w = np.empty((n, len(a), 4))
        for i in range(n):
            for j in range(len(a)):
                w[i, j] = warna(P[i, j], dalam)
        i, j = np.meshgrid(np.arange(n - 1), np.arange(len(a) - 1), indexing='ij')
        k = (i * len(a) + j).reshape(-1)
        q = np.concatenate([np.stack([k, k + 1, k + len(a) + 1], -1), np.stack([k, k + len(a) + 1, k + len(a)], -1)])
        T = P.reshape(-1, 3)
        g = np.cross(T[q[:, 1]] - T[q[:, 0]], T[q[:, 2]] - T[q[:, 0]])
        balik = (g * N.reshape(-1, 3)[q[:, 0]]).sum(1) < 0
        q[balik] = q[balik][:, ::-1]
        b.tambah('papan', T, N.reshape(-1, 3), uv.reshape(-1, 2), q, w.reshape(-1, 4))
    # bibir
    for s in (-1, 1):
        t = [np.array([s * separuh(q), atas(q), z0 + (z1 - z0) * (q + 1) / 2]) for q in np.linspace(-0.995, 0.995, 19)]
        for p, q in zip(t[:-1], t[1:]):
            b.kayu(p, q, 0.055, 0.05, X, warna(np.array([0, 9.0, 0]), False) * [0.75, 0.75, 0.75, 1], ruas=2, hujung=False)


def tutup(b, L, sep, atas, arah=1, hujung=0.97):
    """Penutup yang tidak dilukis, setinggi bibir badan perahu. Permainan menggunakannya supaya air sungai tidak muncul di dalam perahu."""
    ts = np.linspace(-hujung, hujung, 25)
    P = np.array([(s * max(0.01, sep(t) - 0.025), atas(t) - 0.015, arah * t * L / 2) for t in ts for s in (-1, 1)])
    i = np.arange(24) * 2
    q = np.concatenate([np.stack([i, i + 2, i + 3], -1), np.stack([i, i + 3, i + 1], -1)])
    b.tambah('tutup', P, ATAS, P[:, [0, 2]], q if arah > 0 else q[:, ::-1], np.ones(4))


def sampan():
    """Panjang 5 m di sepanjang z; bentuk badannya sama dengan sampan enjin."""
    b = Bina(42)
    L = 5.0
    sep = lambda t: 0.55 * max(0.0, 1 - t * t) ** 0.55
    atas = lambda t: 0.36 + 0.18 * abs(t) ** 3
    bawah = lambda t: atas(t) - 0.36 * (1 - abs(t) ** 4 * 0.6)
    kayu = TUA * [0.8, 0.8, 0.8, 1]
    lambung(b, -L / 2, L / 2, sep, atas, bawah, lambda a: (np.sin(a * np.pi / 2), np.cos(a * np.pi / 2)), lambda p, d: kayu * ([0.8, 0.8, 0.8, 1] if d else [1, 1, 1, 1]), 0.025)
    for t in (-0.35, 0.35):                            # papan duduk, di tempat yang sama seperti dahulu
        b.papan((-0.475, 0.325, t * L / 2 + 0.11), X, -Z, 0.95, 0.22, 0.05, TUA)
    for t in np.linspace(-0.75, 0.75, 9):              # rusuk
        h, y0 = sep(t) - 0.03, bawah(t) + 0.03
        ps = [np.array([h * np.sin(a), atas(t) - (atas(t) - y0) * np.cos(a), t * L / 2]) for a in np.linspace(-1.35, 1.35, 7)]
        for p, q in zip(ps[:-1], ps[1:]):
            b.kayu(p, q, 0.035, 0.03, Z, GELAP, ruas=2, hujung=False)
    for x in (-0.2, 0.0, 0.2):                         # papan lantai
        b.kayu((x, 0.075, -1.5), (x, 0.075, 1.5), 0.17, 0.02, X, TUA)
    for s in (-1, 1):                                  # geladak kecil di haluan dan buritan
        z = [s * L / 2 * q for q in (0.72, 0.84, 0.94)]
        for p, q in zip(z[:-1], z[1:]):
            w = sep((p + q) / L)
            b.kayu((-w, atas(p * 2 / L) - 0.02, (p + q) / 2), (w, atas(p * 2 / L) - 0.02, (p + q) / 2), abs(q - p), 0.03, Z, TUA, ruas=1)
    b.silinder('papan', (0.16, 0.36, -1.7), (0.10, 0.34, 0.9), 0.018, 0.018, 6, TUA)    # dayung di atas papan duduk
    b.papan((0.02, 0.352, 1.45), X, -Z, 0.15, 0.55, 0.018, TUA)
    tutup(b, L, sep, atas)
    return b


def bot():
    """Bot motor kayu 7 m, haluan ke -z, tanpa sebarang tanda. y = 0 ialah garis air."""
    b = Bina(43)
    L = 7.0
    # t = 1 di haluan; z = -t * L/2
    sep = lambda t: 0.93 * (1 - max(0, (t - 0.05) / 0.95) ** 2.3) * (0.86 + 0.14 * min(1, (t + 1) / 0.7))
    atas = lambda t: 0.56 + 0.34 * max(0, (t + 0.1) / 1.1) ** 2 + 0.05 * max(0, -t) ** 2
    bawah = lambda t: -0.36 + 0.62 * max(0, (t - 0.55) / 0.45) ** 2.2 + 0.10 * max(0, -t) ** 2
    warna = lambda p, d: (TUA * [0.75, 0.75, 0.75, 1] if d and p[1] < 9 else CAT_BAWAH if p[1] < 0.03 else CAT)
    b2 = Bina(44)
    lambung(b2, -L / 2, L / 2, sep, atas, bawah, lambda a: (np.sin(a * np.pi / 2) ** 0.62, np.cos(a * np.pi / 2) ** 1.15), warna, 0.035, n=30, m=8)
    for s in b2.isi.values():                          # balikkan supaya haluan ke -z: putar 180 darjah di sekeliling y
        s['titik'] = [t * [-1, 1, -1] for t in s['titik']]
        s['normal'] = [t * [-1, 1, -1] for t in s['normal']]
    b.isi = b2.isi
    tutup(b, L, sep, atas, -1, 0.985)
    # buritan rata
    h, u, k = sep(-1), atas(-1), bawah(-1)
    b.petak('papan', (-h, k + 0.06, L / 2), X, Y, np.linspace(0, 2 * h, 6), np.linspace(0, u - k - 0.06, 4), lambda p, q: np.stack([p / KAYU, 0.2 - q / KAYU], -1), CAT)
    b.petak('papan', (h, k + 0.06, L / 2 - 0.04), -X, Y, np.linspace(0, 2 * h, 6), np.linspace(0, u - k - 0.06, 4), lambda p, q: np.stack([p / KAYU, 0.2 - q / KAYU], -1), TUA)
    b.kayu((-h, u, L / 2 - 0.02), (h, u, L / 2 - 0.02), 0.05, 0.09, ATAS, CAT * [0.75, 0.75, 0.75, 1])
    # geladak haluan, lantai, bangku, kotak enjin
    zs = np.linspace(0.42, 0.93, 9)
    for t0, t1 in zip(zs[:-1], zs[1:]):
        t = (t0 + t1) / 2
        b.kayu((-sep(t) + 0.02, atas(t) - 0.03, -t * L / 2), (sep(t) - 0.02, atas(t) - 0.03, -t * L / 2), (t1 - t0) * L / 2 + 0.005, 0.035, Z, CAT * [0.9, 0.9, 0.85, 1], ruas=1)
    b.kayu((-sep(0.42), atas(0.42) + 0.06, -0.42 * L / 2), (sep(0.42), atas(0.42) + 0.06, -0.42 * L / 2), 0.20, 0.035, ATAS, CAT)
    b.papan((-0.62, -0.10, 2.9), X, -Z, 1.24, 4.3, 0.03, TUA)
    for s in (-1, 1):
        b.papan((s * 0.60 - 0.19, 0.28, 2.7), X, -Z, 0.38, 3.2, 0.04, TUA)
        for z in (2.5, 1.2, -0.3):
            b.kayu((s * 0.60, -0.1, z), (s * 0.60, 0.25, z), 0.06, 0.30, Z, GELAP, ruas=1)
    for o, U, l in (((-0.33, -0.1, 1.5), X, 0.66), ((0.33, -0.1, 1.5), -Z, 1.1), ((0.33, -0.1, 0.4), -X, 0.66), ((-0.33, -0.1, 0.4), Z, 1.1)):
        b.petak('papan', o, U, Y, np.linspace(0, l, 3), (0, 0.3, 0.6), lambda p, q: np.stack([q / KAYU, p / KAYU], -1), CAT * [0.8, 0.8, 0.8, 1])
    b.papan((-0.36, 0.53, 1.53), X, -Z, 0.72, 1.16, 0.03, CAT)
    b.silinder('besi', (0.18, 0.53, 0.7), (0.18, 0.86, 0.7), 0.028, 0.028, 8, np.array([0.05, 0.045, 0.04, 0.5]))       # ekzos
    # kemudi
    b.kayu((0.32, -0.1, -0.95), (0.32, 0.72, -1.05), 0.34, 0.10, X, CAT)
    for a in range(10):
        p, q = (np.array([0.32 + 0.17 * np.cos(v), 0.80 + 0.16 * np.sin(v), -0.90 + 0.05 * np.sin(v)]) for v in (a * 0.6283, (a + 1) * 0.6283))
        b.kayu(p, q, 0.022, 0.022, None, GELAP, ruas=1, hujung=False)
    for v in (0.4, 2.49, 4.6):
        b.kayu((0.32, 0.80, -0.90), (0.32 + 0.17 * np.cos(v), 0.80 + 0.16 * np.sin(v), -0.90 + 0.05 * np.sin(v)), 0.018, 0.018, None, GELAP, ruas=1, hujung=False)
    # bumbung kanvas di atas empat tiang
    for x in (-0.78, 0.78):
        for z in (-1.1, 0.7, 2.4):
            b.silinder('besi', (x, 0.5, z), (x * 0.95, 1.72, z), 0.018, 0.018, 6, np.array([0.12, 0.12, 0.11, 0.35]), hujung=(False, False))
        b.kayu((x * 0.95, 1.72, -1.25), (x * 0.95, 1.72, 2.55), 0.04, 0.04, X, GELAP)
    xs = np.linspace(-0.86, 0.86, 9)
    for atas_, s in ((0.012, 1), (0.0, -1)):
        us, vs = np.meshgrid(xs, np.linspace(2.62, -1.32, 9), indexing='ij')
        y = 1.735 + 0.13 * np.cos(us / 0.86 * np.pi / 2) - 0.025 * np.sin(vs * 3.5) ** 2 + atas_
        P = np.stack([us, y, vs], -1).reshape(-1, 3)
        i, j = np.meshgrid(np.arange(8), np.arange(8), indexing='ij')
        k = (i * 9 + j).reshape(-1)
        q = np.concatenate([np.stack([k, k + 9, k + 10], -1), np.stack([k, k + 10, k + 1], -1)])
        n = np.stack([us * 0.25, np.ones_like(us), np.zeros_like(us)], -1).reshape(-1, 3)
        b.tambah('besi', P, n / np.linalg.norm(n, axis=1, keepdims=True) * s, P[:, [0, 2]] / 2.7, q if s > 0 else q[:, ::-1], KANVAS * [s * 0.2 + 0.8, s * 0.2 + 0.8, s * 0.2 + 0.8, 1])
    for x in (-0.86, 0.86):                            # juntaian kanvas
        us = np.linspace(-1.32, 2.62, 15)
        y1 = 1.745 - 0.025 * np.sin(us * 3.5) ** 2
        P = np.stack([np.c_[np.full(15, x), y1, us], np.c_[np.full(15, x * 1.02), y1 - 0.13 - 0.02 * np.sin(us * 9), us]], 1).reshape(-1, 3)
        i = np.arange(14) * 2
        q = np.concatenate([np.stack([i, i + 2, i + 3], -1), np.stack([i, i + 3, i + 1], -1)])
        q = np.concatenate([q, q[:, ::-1]])
        b.tambah('besi', P, (np.sign(x), 0, 0), P[:, [2, 1]] / 2.7, q, KANVAS)
    # tali tambatan ke tiang jeti (jeti di sebelah barat)
    for z0, z1 in ((-3.0, -3.6), (3.2, 2.3)):
        p, q = np.array([-0.55 if z0 < 0 else -0.8, 0.80 if z0 < 0 else 0.62, z0]), np.array([-1.42, 1.35, z1])
        t = np.linspace(0, 1, 7)[:, None]
        tali = p + (q - p) * t - ATAS * 0.18 * np.sin(np.pi * t)
        for a, c in zip(tali[:-1], tali[1:]):
            b.kayu(a, c, 0.022, 0.022, None, np.array([1.0, 0.9, 0.7, 0]), ruas=2, hujung=False)
    b.kayu((0, -0.30, 3.56), (0, 0.50, 3.56), 0.36, 0.035, Z, CAT_BAWAH)     # kemudi bawah air
    return b


SEMUA = {'jeti': jeti, 'sampan': sampan, 'bot': bot}
if __name__ == '__main__':
    for nama in sys.argv[1:] or SEMUA:
        m = SEMUA[nama]()
        m.bayang(24, 0.8)
        m.tulis(badan.KERJA.parent / f'{nama}.glb', nama)
