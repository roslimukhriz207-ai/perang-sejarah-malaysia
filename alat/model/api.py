"""Nyala dan asap untuk bangunan yang terbakar: simulasi gas panas dua dimensi kami sendiri, tanpa gambar atau rakaman sesiapa.

nyala.png: 8 x 8 bingkai (128 x 256) yang berulang tanpa sambungan. Merah = haba, hijau = haba yang dikaburkan (cahaya di sekelilingnya).
asap.png:  8 x 8 bingkai (128 x 128) bagi satu gumpalan dari lahir hingga hilang. Merah = cahaya dari bawah, hijau = cahaya dari atas, alfa = tebal.
Jalankan: python alat/model/api.py, kemudian node alat/model/mampat.mjs nyala asap
"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom

import badan

BINGKAI, KELUAR = 64, badan.KERJA.parent


class Gas:
    """Gas tak termampat pada grid (y ke atas, x ke kanan). Sempadannya bersambung; lapisan di atas dan bawah diredam."""

    def __init__(self, tinggi, lebar, benih):
        self.r = np.random.default_rng(benih)
        self.h, self.w = tinggi, lebar
        self.u, self.v = np.zeros((tinggi, lebar)), np.zeros((tinggi, lebar))
        ky, kx = np.meshgrid(np.fft.fftfreq(tinggi), np.fft.rfftfreq(lebar), indexing='ij')
        k2 = kx ** 2 + ky ** 2
        k2[0, 0] = 1
        self.kx, self.ky, self.k2 = kx, ky, k2
        self.gy, self.gx = np.meshgrid(np.arange(tinggi), np.arange(lebar), indexing='ij')

    def bawa(self, f, dt, susun=1):
        """Nilai di setiap petak datang dari tempat gas itu berada sebentar tadi."""
        return map_coordinates(f, [self.gy - dt * self.v, self.gx - dt * self.u], order=susun, mode='grid-wrap')

    def unjur(self, kembang=None):
        a, b = np.fft.rfft2(self.u), np.fft.rfft2(self.v)
        d = (a * self.kx + b * self.ky) / self.k2
        a, b = a - d * self.kx, b - d * self.ky
        if kembang is not None:                                       # gas yang terbakar mengembang: aliran keluar dari puncanya
            s = np.fft.rfft2(kembang - kembang.mean()) * -1j / (2 * np.pi * self.k2)
            a, b = a + s * self.kx, b + s * self.ky
        self.u, self.v = np.fft.irfft2(a, (self.h, self.w)), np.fft.irfft2(b, (self.h, self.w))

    def pusar(self, kuat):
        """Kembalikan pusaran kecil yang hilang akibat grid."""
        w = (np.roll(self.v, -1, 1) - np.roll(self.v, 1, 1) - np.roll(self.u, -1, 0) + np.roll(self.u, 1, 0)) / 2
        m = np.abs(w)
        nx, ny = (np.roll(m, -1, 1) - np.roll(m, 1, 1)) / 2, (np.roll(m, -1, 0) - np.roll(m, 1, 0)) / 2
        l = np.hypot(nx, ny) + 1e-5
        return kuat * ny / l * w, -kuat * nx / l * w

    def langkah(self, dt, angkat, pusaran, redam, kembang=None):
        fx, fy = self.pusar(pusaran)
        self.u += dt * fx
        self.v += dt * (fy + angkat)
        self.unjur(kembang)
        self.u, self.v = self.bawa(self.u, dt) * redam, self.bawa(self.v, dt) * redam


def hingar(r, n, skala):
    a = gaussian_filter(r.normal(size=n), skala, mode='wrap')
    return a / a.std()


def nyala():
    """Api yang keluar dari celah selebar setengah bingkai. Setiap petak gas panas menyejuk pada kadar tetap, jadi lidahnya bertepi tajam."""
    h, w, sub, panas, lebih = 384, 192, 5, 90, 20
    g, T = Gas(h, w, 7), np.zeros((h, w))
    x = (np.arange(w) + 0.5) / w - 0.5
    redam = np.ones((h, 1))
    redam[320:] = np.linspace(1, 0.75, h - 320)[:, None]
    redam[:4] = 0.7
    fasa = [hingar(g.r, 4096, s) for s in (6, 9, 13, 7)]
    hasil = []
    for n in range(panas + BINGKAI + lebih):
        for k in range(sub):
            t = n * sub + k
            punca = sum(np.exp(-((x - c - 0.03 * f[(t * 2 + 700) % 4096]) / s) ** 2) * (1.0 + 0.45 * f[t % 4096]) for f, c, s in zip(fasa, (-0.17, -0.05, 0.07, 0.18), (0.06, 0.075, 0.075, 0.06)))
            S = np.clip(punca, 0, 1.3) * np.linspace(1, 0.4, 16)[:, None]
            T[8:24] = np.maximum(T[8:24], S)
            K = np.zeros((h, w))
            K[8:24] = S * 0.055
            g.langkah(1.0, 0.060 * T, 0.30, redam, K)
            T = np.clip(g.bawa(T, 1.0) - 0.0062 - 0.011 * np.clip(np.abs(x) - 0.22, 0, None) * 4, 0, None) * np.minimum(1, redam + 0.02)
        if n >= panas:
            hasil.append(T[10:330, 16:176].copy())
    a = np.array(hasil)
    b = a[:BINGKAI].copy()
    for i in range(lebih):                                            # sambungkan hujung dengan permulaan
        q = (i + 0.5) / lebih
        b[i] = a[i] * q + a[BINGKAI + i] * (1 - q)
    b = np.array([zoom(f, (256 / f.shape[0], 128 / f.shape[1]), order=1) for f in b])
    # api sebenar tebal: dua lapisan lagi daripada masa yang lain, dicerminkan atau dikecilkan, di belakang lapisan pertama
    kecil = np.array([np.pad(zoom(f, (0.78, 0.78), order=1), ((0, 256 - 200), (14, 14)))[:256, :128] for f in b])
    b = 1 - (1 - np.clip(b, 0, 1)) * (1 - 0.62 * np.clip(np.roll(b, 23, 0)[:, :, ::-1], 0, 1)) * (1 - 0.72 * np.clip(np.roll(kecil, 41, 0), 0, 1))
    # tepi yang lembut: haba dikurangkan, bukan digelapkan, jadi lidahnya mengecil dan tidak terpotong. Pangkalnya melengkung.
    lu, lv = np.abs((np.arange(128) + 0.5) / 128 - 0.5) * 2, np.arange(256)[:, None] / 256
    haba = np.clip(b - np.clip((lu - 0.62) / 0.34, 0, 1) ** 1.5 * 1.1 - np.clip(1 - lv / (0.02 + 0.10 * lu ** 2), 0, 1) * 1.1 - np.clip((lv - 0.86) / 0.13, 0, 1), 0, 1)
    tepi = np.clip((1 - lu) / 0.12, 0, 1) * np.clip((1 - lv) / 0.06, 0, 1)
    kabur = np.array([gaussian_filter(f, (11, 8)) for f in haba]) * tepi
    return np.stack([haba, np.clip(kabur * 1.3, 0, 1), np.zeros_like(haba), np.ones_like(haba)], -1)


def gumpal(benih):
    """Satu gumpalan asap: gas hangat yang bergolak, mengembang dan menipis. Pulangkan tebalnya dalam 64 bingkai."""
    n, sub = 256, 4
    g = Gas(n, n, benih)
    y, x = np.meshgrid((np.arange(n) + 0.5) / n - 0.5, (np.arange(n) + 0.5) / n - 0.5, indexing='ij')
    b = [gaussian_filter(g.r.normal(size=(n, n)), s, mode='wrap') for s in (6, 13, 24)]
    b = [q / q.std() for q in b]
    psi = gaussian_filter(g.r.normal(size=(n, n)), 13, mode='wrap')
    psi *= 4.2 / psi.std()
    g.u, g.v = np.gradient(psi, axis=0), -np.gradient(psi, axis=1)        # pusaran awal di seluruh gumpalan
    P = np.clip((0.20 - np.hypot(x, y * 1.1)) / 0.06 + b[0] * 0.25 + b[1] * 0.45 + b[2] * 0.3, 0, 1)
    T = P * (1 + 0.6 * b[1])
    hasil = []
    for k in range(BINGKAI):
        for _ in range(sub):
            g.langkah(1.0, 0.0050 * T, 0.16, 0.990)
            berat = P.sum() + 1e-6
            g.v -= (g.v * P).sum() / berat * 0.15                     # kekalkan gumpalan di tengah bingkai
            g.u -= (g.u * P).sum() / berat * 0.15
            kembang = 0.0026 * (1 - 0.6 * k / BINGKAI)
            s = [g.gy - g.v - (g.gy - n / 2) * kembang, g.gx - g.u - (g.gx - n / 2) * kembang]
            P, T = (map_coordinates(f, s, order=1, mode='constant') for f in (P, T))
        hasil.append(P.copy())
    return np.array(hasil)


def asap():
    """Gumpalan berlapis tiga, dengan cahaya api dari bawah dan cahaya langit dari atas dikira melalui tebalnya."""
    n = 256
    a, b, c = gumpal(19), gumpal(31)[:, :, ::-1], gumpal(47)
    a = 1 - (1 - a * 0.85) * (1 - b * 0.75) * (1 - c * 0.75)
    a = np.array([gaussian_filter(f, 3.0 + 4.5 * k / BINGKAI) for k, f in enumerate(a)])[:, ::2, ::2]
    a = 1 - np.exp(-a * 3.2)                                           # gumpalan yang padat di tengah, bukan helaian nipis
    q = (np.arange(n // 2) + 0.5) / (n // 2) - 0.5
    jarak = np.hypot(*np.meshgrid(q, q))
    a = a * np.clip((0.5 - jarak) / 0.20, 0, 1) ** 1.2                # bulat dan lembut di tepi, supaya bingkainya tidak kelihatan
    bawah = np.array([np.exp(-np.cumsum(f, 0) * 0.055) for f in a])           # baris 0 = bawah
    atas = np.array([np.exp(-np.cumsum(f[::-1], 0)[::-1] * 0.055) for f in a])
    halus = np.array([gaussian_filter(f, 1.2) - gaussian_filter(f, 5) for f in a])      # gulungan kecil lebih jelas
    return np.stack([np.clip(bawah + halus * 0.9, 0, 1), np.clip(atas + halus * 0.9, 0, 1), np.zeros_like(a), np.clip(a, 0, 1)], -1)


def helaian(f):
    """64 bingkai (y ke atas) kepada satu gambar 8 x 8; bingkai 0 di kiri atas."""
    _, h, w, c = f.shape
    f = f[:, ::-1]
    return Image.fromarray((f.reshape(8, 8, h, w, c).transpose(0, 2, 1, 3, 4).reshape(8 * h, 8 * w, c) * 255 + 0.5).astype(np.uint8))


if __name__ == '__main__':
    for nama, f in (('nyala', nyala()), ('asap', asap())):
        helaian(f).save(KELUAR / (nama + '.png'))
        print(nama, f.shape, 'purata', f[..., 0].mean().round(3), 'paling terang', f[..., 0].max().round(3), 'lompatan bingkai', np.abs(np.diff(f[..., 0], axis=0)).mean().round(4), 'hujung ke mula', np.abs(f[-1, ..., 0] - f[0, ..., 0]).mean().round(4))
