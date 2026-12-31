"""Gambar daun untuk pokok dan belukar: ranting getah (daun bertiga), ranting hutan, pelepah kelapa dan torehan getah, dalam satu gambar 1024 x 1024.

Daunnya daripada island_tree_02 (Poly Haven, CC0). Pelepah, torehan dan mangkuk susu getah dilukis sendiri.
Jalankan: python alat/model/daunan.py            (menulis binaan/model/ranting-warna.png dan ranting-normal.png)
"""
import numpy as np
from PIL import Image
from scipy import ndimage

import badan
import tekstur as T

SUMBER = badan.AKAR / 'binaan/sumber/polyhaven'
KELUAR = badan.KERJA.parent
PELEPAH_PAKU = (88, 240, 110, 975)          # [x0, x1, y0, y1] dalam gambar fern_02 1024 x 1024
S = 2048                                   # dilukis dua kali ganda, kemudian dikecilkan
# [x0, x1, y0, y1] daun dalam gambar sumber 1024 x 1024; tangkainya di bawah
DAUN = [(162, 350, 17, 406), (706, 840, 18, 428), (365, 499, 33, 374), (525, 669, 46, 376), (13, 190, 640, 1002), (218, 368, 593, 1024)]
# tempat setiap gambar: x, y, lebar, tinggi (pecahan). Tangkai ranting di bawah-tengah; pangkal pelepah di kiri-tengah.
PETAK = {'getah0': (0, 0, .5, .4), 'getah1': (.5, 0, .5, .4), 'hutan0': (0, .4, .375, .35), 'hutan1': (.375, .4, .375, .35), 'pelepah': (0, .75, 1, .25), 'toreh': (.75, .4, .125, .35), 'paku': (.875, .4, .125, .32), 'polos': (.875, .72, .125, .03)}


class Kanvas:
    def __init__(self):
        self.warna, self.alfa = np.zeros((S, S, 3)), np.zeros((S, S))
        self.normal = np.zeros((S, S, 3)); self.normal[..., 2] = 1

    def tampal(self, warna, normal, a, x, y):
        """Letak keping di atas yang sedia ada. warna linear; a: 0..1."""
        h, w = a.shape
        x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, S), min(y + h, S)
        if x1 <= x0 or y1 <= y0:
            return
        s, k = (slice(y0, y1), slice(x0, x1)), (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
        q = a[k][..., None]
        self.warna[s] = self.warna[s] * (1 - q) + warna[k] * q
        self.normal[s] = self.normal[s] * (1 - q) + normal[k] * q
        self.alfa[s] = np.maximum(self.alfa[s], a[k])


def baca():
    w = T.linear(np.asarray(Image.open(SUMBER / 'island_tree_02_leaves_diff.jpg').convert('RGB')) / 255.0)
    a = np.asarray(Image.open(SUMBER / 'island_tree_02_leaves_alpha.png').convert('L')) / 255.0
    a = np.where(ndimage.binary_opening(a > 0.5, iterations=5), a, 0)              # buang garisan halus di tepi daun
    n = np.asarray(Image.open(SUMBER / 'island_tree_02_leaves_nor_gl.jpg').convert('RGB')) / 127.5 - 1
    hasil = []
    for x0, x1, y0, y1 in DAUN:
        s = (slice(y0, y1), slice(x0, x1))
        l, _ = ndimage.label(a[s] > 0.5)                                            # satu kepingan terbesar sahaja
        besar = l == 1 + np.argmax(np.bincount(l.ravel())[1:])
        hasil.append((w[s], n[s], a[s] * ndimage.binary_dilation(besar, iterations=2)))
    return hasil


def daun(k, sumber, pangkal, sudut, panjang, r, lebar=1.0, hijau=(1, 1, 1), condong=(0, 0), gelap=1.0):
    """Sehelai daun. pangkal: piksel; sudut: arah hujungnya (0 = ke atas, + = ikut jam); panjang: piksel."""
    w, n, a = sumber
    h0, l0 = a.shape
    sk, c, s = panjang / h0, np.cos(sudut), np.sin(sudut)
    n_ = int(panjang * 1.25) + 4
    yy, xx = np.mgrid[-n_:n_ + 1, -n_:n_ + 1].astype(float)
    # koordinat daun: v ke hujung, u ke sisi
    u, v = xx * c + yy * s, xx * s - yy * c
    px, py = l0 / 2 + u / (sk * lebar), h0 - 1 - v / sk
    q = lambda b: ndimage.map_coordinates(b, [py, px], order=1, cval=0)
    A = np.clip(q(a) * 1.6 - 0.3, 0, 1)
    if A.max() <= 0:
        return
    B = ndimage.gaussian_filter(a, 1) + 1e-3
    W = np.stack([q(w[..., i] * a) for i in range(3)], -1) / np.maximum(q(a), 0.05)[..., None]
    rata = np.array([0.045, 0.085, 0.018])                                           # hijau daun getah tua, linear
    terang = W @ np.array([0.2126, 0.7152, 0.0722])
    W = (0.45 * W + 0.55 * rata * (terang / 0.075)[..., None]) * np.array(hijau) * gelap
    N = np.stack([q(n[..., i]) for i in range(3)], -1)
    N = np.stack([N[..., 0] * c + N[..., 1] * s + condong[0], -N[..., 0] * s + N[..., 1] * c + condong[1], np.maximum(N[..., 2], 0.3)], -1)
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    k.tampal(W, N, A, int(pangkal[0]) - n_, int(pangkal[1]) - n_)


def garis(k, titik, r0, r1, warna):
    """Tangkai: garisan yang menirus, dengan normal bulat."""
    titik = np.asarray(titik, float)
    lo, hi = np.floor(titik.min(0) - r0 - 2).astype(int), np.ceil(titik.max(0) + r0 + 2).astype(int)
    yy, xx = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1].astype(float)
    jauh, nx, ny = np.full(xx.shape, 1e9), np.zeros(xx.shape), np.zeros(xx.shape)
    m = len(titik) - 1
    for i in range(m):
        a, d = titik[i], titik[i + 1] - titik[i]
        t = np.clip(((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / (d @ d + 1e-9), 0, 1)
        r = r0 + (r1 - r0) * (i + t) / m
        ex, ey = (xx - a[0] - d[0] * t) / r, (yy - a[1] - d[1] * t) / r
        e = np.hypot(ex, ey)
        lebih = e < jauh
        jauh, nx, ny = np.where(lebih, e, jauh), np.where(lebih, ex, nx), np.where(lebih, ey, ny)
    A = np.clip((1 - jauh) * r1 + 0.5, 0, 1)
    N = np.stack([nx, -ny, np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0.05, 1))], -1)
    k.tampal(np.broadcast_to(warna, N.shape) * (0.75 + 0.25 * N[..., 2:]), N / np.linalg.norm(N, axis=-1, keepdims=True), A, lo[0], lo[1])


def kotak(nama):
    return [int(round(q * S)) for q in PETAK[nama]]


KAYU, TANGKAI = np.array([0.09, 0.075, 0.055]), np.array([0.07, 0.085, 0.03])


def ranting_getah(k, nama, sumber, r):
    """Daun getah: tiga helai pada hujung setiap tangkai panjang, berkumpul di hujung ranting."""
    x, y, l, t = kotak(nama)
    ranting = [(x + l * 0.5, y + t * 0.98), (x + l * (0.5 + r.normal(0, 0.03)), y + t * 0.72), (x + l * (0.5 + r.normal(0, 0.05)), y + t * 0.46)]
    garis(k, ranting, 9, 5, KAYU)
    kumpul = []
    for i in range(23):
        f = r.uniform(0.35, 1) if i > 7 else 1.0
        p = np.array(ranting[1]) * (1 - f) + np.array(ranting[2]) * f
        kumpul.append((f, p, (i / 22 - 0.5) * 4.3 + r.normal(0, 0.2)))
    r.shuffle(kumpul)
    for lapis, (f, p, a) in enumerate(kumpul):
        tp = t * r.uniform(0.16, 0.36)
        q = p + np.array([np.sin(a), -np.cos(a)]) * tp
        q = np.clip(q, (x + t * 0.27, y + t * 0.29), (x + l - t * 0.27, y + t * 0.86))
        garis(k, [p, (p + q) / 2 + r.normal(0, 4, 2), q], 3.6, 2.6, TANGKAI)
        gelap = 0.55 + 0.45 * lapis / len(kumpul)
        arah = np.arctan2(*(q - p) * (1, -1))
        panj = t * r.uniform(0.20, 0.27)
        kuning = r.uniform() < 0.06
        for d in (-0.95, 0.95, 0.0):
            hijau = np.array([1, 1, 1]) * r.uniform(0.85, 1.2) * (np.array([2.0, 1.15, 0.8]) if kuning else np.array([r.uniform(0.85, 1.15), 1, r.uniform(0.8, 1.1)]))
            daun(k, sumber[r.integers(len(sumber))], q, arah + d + r.normal(0, 0.12), panj * (0.92 if d else 1.0), r, lebar=0.78, hijau=hijau, condong=r.normal(0, 0.28, 2), gelap=gelap)


def ranting_hutan(k, nama, sumber, r):
    """Ranting berdaun rapat dan ringkas, tersusun berselang-seli."""
    x, y, l, t = kotak(nama)
    hujung = [(0.5, 0.12), (0.2, 0.34), (0.8, 0.32), (0.13, 0.62), (0.87, 0.60)]
    asas, siap = np.array([x + l * 0.5, y + t * 0.98]), []
    for hx, hy in hujung:
        h = np.array([x + l * (hx + r.normal(0, 0.02)), y + t * (hy + 0.06)])
        c = np.array([x + l * 0.5, h[1] * 0.45 + asas[1] * 0.55])
        lengkung = [(1 - u) ** 2 * asas + 2 * u * (1 - u) * c + u * u * h for u in np.linspace(0, 1, 8)]
        garis(k, lengkung, 7, 3, KAYU)
        for i in range(15):
            u = 0.24 + 0.76 * i / 14
            p = (1 - u) ** 2 * asas + 2 * u * (1 - u) * c + u * u * h
            d = 2 * (1 - u) * (c - asas) + 2 * u * (h - c)
            siap.append((p, np.arctan2(d[0], -d[1]) + (0 if i == 14 else (1 if i % 2 else -1) * r.uniform(0.6, 1.15)), t * r.uniform(0.14, 0.215)))
    r.shuffle(siap)
    for i, (p, a, panj) in enumerate(siap):
        q = p + np.array([np.sin(a), -np.cos(a)]) * panj
        if not (x + 6 < q[0] < x + l - 6 and y + 6 < q[1] < y + t - 6):
            continue
        daun(k, sumber[r.integers(len(sumber))], p, a, panj, r, lebar=0.85, hijau=np.array([r.uniform(0.75, 1.1), 1, r.uniform(0.7, 1.0)]) * r.uniform(0.7, 1.1), condong=r.normal(0, 0.32, 2), gelap=0.5 + 0.5 * i / len(siap))


def pelepah(k, r):
    """Pelepah kelapa: tulang tengah mendatar, kira-kira 70 helai daun kecil pada setiap belah, condong ke hujung."""
    x, y, l, t = kotak('pelepah')
    cy = y + t / 2
    tulang = lambda u: np.array([x + 8 + (l - 30) * u, cy])
    helai = [(u + r.normal(0, 0.002), s) for u in np.linspace(0.14, 0.985, 70) for s in (-1, 1)]
    r.shuffle(helai)
    for i, (u, s) in enumerate(helai):
        bentuk = np.sin(np.pi * np.clip(0.18 + 0.80 * u, 0, 1)) ** 0.55
        panj = t * 0.49 * bentuk * r.uniform(0.88, 1.0)
        condong = np.radians(38 + 34 * u + r.normal(0, 3))                         # semakin ke hujung semakin selari dengan tulang
        p0 = tulang(u); p1 = p0 + np.array([np.sin(condong), s * np.cos(condong)]) * panj / max(np.cos(condong) ** 0.5, 0.55)
        p1[0] = min(p1[0], x + l - 6); p1[1] = np.clip(p1[1], y + 5, y + t - 5)
        kuning = 0.18 + 0.5 * (r.uniform() < 0.07)
        w = np.array([0.055 + 0.10 * kuning, 0.10 + 0.045 * kuning, 0.022]) * r.uniform(0.7, 1.15) * (0.6 + 0.4 * i / len(helai))
        lebar = 5.6 * (0.65 + 0.35 * bentuk)
        lo, hi = np.floor(np.minimum(p0, p1) - lebar - 2).astype(int), np.ceil(np.maximum(p0, p1) + lebar + 2).astype(int)
        yy, xx = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1].astype(float)
        d = p1 - p0; pj = np.linalg.norm(d); d /= pj
        v, h = (xx - p0[0]) * d[0] + (yy - p0[1]) * d[1], (xx - p0[0]) * -d[1] + (yy - p0[1]) * d[0]
        f = np.clip(v / pj, 0, 1)
        had = lebar * np.minimum(1, 0.45 + 4 * f) * (1 - f ** 2.6)
        A = np.clip(had - np.abs(h) + 0.5, 0, 1) * ((v > 0) & (v < pj))
        lipat = np.sign(h) * 0.42                                                    # setiap helai berlipat di sepanjang tengahnya
        N = np.stack([-d[1] * lipat, -d[0] * lipat, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
        W = w * (0.82 + 0.36 * (h > 0) + 0.25 * np.exp(-(h / 1.2) ** 2))[..., None] * (1 + np.array([0.5, 0.2, 0]) * f[..., None] ** 5)
        k.tampal(W, N, A, lo[0], lo[1])
    garis(k, [tulang(-0.003), tulang(0.5), tulang(1.0)], 17, 3, np.array([0.15, 0.15, 0.045]))


def toreh(k, r):
    """Panel torehan getah: kulit baharu yang licin, takik condong dengan garis susu, dan alur ke mangkuk."""
    x, y, l, t = kotak('toreh')
    yy, xx = np.mgrid[0:t, 0:l].astype(float)
    u, v = xx / l, yy / t                                                             # v ke bawah
    serat = ndimage.gaussian_filter(r.normal(0, 1, (t, l)), (26, 1.4)); serat /= serat.std()
    tompok = ndimage.gaussian_filter(r.normal(0, 1, (t, l)), 22); tompok /= tompok.std()
    w = np.array([0.20, 0.125, 0.070]) * np.exp(0.10 * serat + 0.10 * tompok)[..., None]
    takik = 0.60 + 0.22 * u                                                          # condong 30 darjah
    # bekas torehan harian: garisan halus yang selari di atas takik
    w *= (1 - 0.16 * (np.sin((v - 0.22 * u) * 2 * np.pi * 46) > 0.55) * (v < takik))[..., None]
    j = (v - takik) * t
    w = np.where((np.abs(j) < 9)[..., None], np.array([0.30, 0.19, 0.10]), w)       # kulit yang baru dipotong
    w = np.where((np.abs(j - 7) < 4.5)[..., None], np.array([0.62, 0.60, 0.52]), w)  # susu dalam takik
    alur = (np.abs((u - 0.93) * l) < 4.5) & (v > 0.80) & (v < 0.965)
    w = np.where(alur[..., None], np.array([0.60, 0.58, 0.50]), w)
    bawah = (j > 12) & ~alur
    w = np.where(bawah[..., None], np.array([0.085, 0.072, 0.056]) * np.exp(0.22 * serat + 0.25 * tompok)[..., None], w)
    tepi = np.minimum.reduce([xx, l - 1 - xx, yy, t - 1 - yy]) + tompok * 5
    N = np.zeros((t, l, 3)); N[..., 2] = 1; N[..., 1] = np.where(np.abs(j) < 9, 0.55, 0) ; N[..., 0] = 0.12 * serat
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    k.tampal(w, N, np.clip(tepi / 3, 0, 1), x, y)


def paku(k):
    """Satu pelepah paku pakis daripada fern_02 (Poly Haven, CC0), pangkalnya di bawah."""
    x, y, l, t = kotak('paku')
    w = T.linear(np.asarray(Image.open(SUMBER / 'fern_02/textures/fern_02_diff_1k.jpg').convert('RGB')) / 255.0)
    a = np.asarray(Image.open(SUMBER / 'fern_02/fern_02_alpha.png').convert('L')) / 255.0
    n = np.asarray(Image.open(SUMBER / 'fern_02/textures/fern_02_nor_gl_1k.jpg').convert('RGB')) / 127.5 - 1
    a[165:212, 214:] = 0                                                              # garisan sesat di tepi pelepah
    x0, x1, y0, y1 = PELEPAH_PAKU
    py, px = np.meshgrid(np.linspace(y0, y1, t), np.linspace(x0, x1, l), indexing='ij')
    q = lambda b: ndimage.map_coordinates(b, [py, px], order=1)
    A = q(a); W = np.stack([q(w[..., i]) for i in range(3)], -1); N = np.stack([q(n[..., i]) for i in range(3)], -1)
    k.tampal(W * np.array([0.8, 0.95, 0.7]), N / np.linalg.norm(N, axis=-1, keepdims=True), np.clip(A * 1.3 - 0.1, 0, 1), x, y)


def polos(k):
    """Tompok pejal putih: warnanya datang daripada bucu (mangkuk, dawai, buah kelapa)."""
    x, y, l, t = kotak('polos')
    k.tampal(np.full((t, l, 3), 0.5), np.broadcast_to([0.0, 0, 1], (t, l, 3)), np.ones((t, l)), x, y)


def lukis():
    k, r, sumber = Kanvas(), np.random.default_rng(7), baca()
    for n in ('getah0', 'getah1'):
        ranting_getah(k, n, sumber, r)
    for n in ('hutan0', 'hutan1'):
        ranting_hutan(k, n, sumber, r)
    pelepah(k, r); toreh(k, r); paku(k); polos(k)
    # di luar daun: purata warna daun di sekitarnya (tepi daun sahaja terlalu gelap), supaya daun tidak menjadi gelap apabila gambarnya dikecilkan
    pejal = k.alfa > 0.5
    i = ndimage.distance_transform_edt(~pejal, return_distances=False, return_indices=True)
    kabur = lambda a: ndimage.gaussian_filter(a, 24, truncate=2.5)
    rata = np.stack([kabur(k.warna[..., c] * pejal) for c in range(3)], -1) / np.maximum(kabur(pejal.astype(float)), 1e-4)[..., None]
    warna = np.where(pejal[..., None], k.warna, rata[tuple(i)]); normal = np.where(pejal[..., None], k.normal, k.normal[tuple(i)])
    kecil = lambda a: a.reshape(S // 2, 2, S // 2, 2, *a.shape[2:]).mean((1, 3))
    return kecil(warna), kecil(normal), kecil(k.alfa)


if __name__ == '__main__':
    warna, normal, alfa = lukis()
    srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
    Image.fromarray((np.clip(np.dstack([srgb(np.clip(warna, 0, 1)), alfa]), 0, 1) * 255 + 0.5).astype('u1')).save(KELUAR / 'ranting-warna.png')
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    Image.fromarray(((normal * 0.5 + 0.5) * 255 + 0.5).astype('u1')).save(KELUAR / 'ranting-normal.png')
