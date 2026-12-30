"""Alat bertukang untuk bangunan Bukit Kepong: kayu, papan, zink dan tiang batu, dengan bayang sudut yang dibakar pada bucu.

Paksi: x ke timur, y ke atas, z ke selatan, meter. Asal model di atas tanah, di pusat bangunan.
Gambar kayu dan zink dikongsi oleh semua bangunan dan dipasang oleh percubaan/js/tempat.js. Setiap bucu membawa:
  COLOR_0     warna linear; alfa = cat (papan), karat (zink, besi), kotoran (batu), lumut (atap), kayu yang dipotong (kulit)
  TEXCOORD_0  gambar kayu (1.57 m) atau zink (2.7 m)
  TEXCOORD_1  x = cahaya sekeliling yang sampai (0..1), y = nombor rawak bagi setiap keping
"""
import json
import struct

import bpy  # noqa: F401  mesti sebelum mathutils
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

KAYU, ZINK, ATAP, KULIT = 1.57, 2.7, 2.6, 1.0   # meter bagi satu gambar
BARIS, MULA_BARIS = 14, 76 / 2048            # papan dalam gambar kayu, dan sempadan papan pertama
GELOMBANG = 28                               # gelombang dalam gambar zink
ATAS = np.array([0.0, 1.0, 0.0])


def srgb(*w):
    w = np.array(w) / 255
    return np.where(w <= 0.04045, w / 12.92, ((w + 0.055) / 1.055) ** 2.4)


# warna linear + alfa. Krim dan coklat mengikut model muzium (docs/rujukan/bukit-kepong.md); kayu tanpa cat kekal warna gambarnya
KRIM = np.r_[srgb(214, 199, 160), 1.0]
COKLAT = np.r_[srgb(92, 62, 43), 1.0]
MENTAH = np.array([1.0, 1.0, 1.0, 0.0])
BATU = np.r_[srgb(182, 170, 148), 0.0]


def satuan(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


class Bina:
    def __init__(self, benih):
        self.r, self.isi, self.gambar = np.random.default_rng(benih), {}, {}

    # ---------- asas ----------
    def tambah(self, bahan, titik, normal, uv, muka, warna):
        n = len(titik)
        s = self.isi.setdefault(bahan, dict(titik=[], normal=[], uv=[], warna=[], rawak=[], muka=[], bil=0))
        s['titik'].append(np.asarray(titik, float))
        s['normal'].append(np.broadcast_to(normal, (n, 3)).astype(float))
        s['uv'].append(np.asarray(uv, float))
        s['warna'].append(np.broadcast_to(warna, (n, 4)).astype(float))
        s['rawak'].append(np.full(n, self.r.uniform()))
        s['muka'].append(np.asarray(muka, int) + s['bil'])
        s['bil'] += n

    def petak(self, bahan, asal, U, V, us, vs, uvf, warna, lubang=(), atas=None):
        """Grid rata menghadap U x V. lubang: (u0, u1, v0, v1). uvf(u, v) -> uv. atas(u): had atas v bagi setiap lajur."""
        asal, U, V = (np.asarray(q, float) for q in (asal, U, V))
        us, vs = np.unique(np.round(us, 5)), np.unique(np.round(vs, 5))
        a, b = np.meshgrid(us, vs, indexing='ij')
        if atas is not None:
            b = np.minimum(b, np.array([atas(u) for u in us])[:, None])
        titik = asal + a[..., None] * U + b[..., None] * V
        i, j = np.meshgrid(np.arange(len(us) - 1), np.arange(len(vs) - 1), indexing='ij')
        cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
        ada = np.ones(cu.shape, bool)
        for u0, u1, v0, v1 in lubang:
            ada &= ~((cu > u0) & (cu < u1) & (cv > v0) & (cv < v1))
        k = (i * len(vs) + j)[ada]
        q = np.concatenate([np.stack([k, k + len(vs), k + len(vs) + 1], -1), np.stack([k, k + len(vs) + 1, k + 1], -1)])
        P = titik.reshape(-1, 3)
        luas = np.linalg.norm(np.cross(P[q[:, 1]] - P[q[:, 0]], P[q[:, 2]] - P[q[:, 0]]), axis=1)
        q = q[luas > 1e-7]
        if not len(q):
            return
        guna, semula = np.unique(q, return_inverse=True)
        self.tambah(bahan, P[guna], satuan(np.cross(U, V)), uvf(a, b).reshape(-1, 2)[guna], semula.reshape(-1, 3), warna)

    # ---------- kayu ----------
    def _baris(self):
        return MULA_BARIS + self.r.integers(BARIS) / BARIS, self.r.uniform()

    def kayu(self, p, q, lebar, tebal, sisi=None, warna=MENTAH, bahan='papan', ruas=0.7, hujung=True):
        """Sebatang kayu dari p ke q. lebar diukur ke arah sisi, tebal ke arah yang satu lagi. Setiap muka ialah satu papan dalam gambar."""
        p, q = np.asarray(p, float), np.asarray(q, float)
        L, d = np.linalg.norm(q - p), satuan(q - p)
        sisi = np.asarray(sisi if sisi is not None else (np.cross(d, ATAS) if abs(d[1]) < 0.95 else (1, 0, 0)), float)
        sisi = satuan(sisi - d * (sisi @ d))
        lain = np.cross(sisi, d)                                   # sisi x d
        us = np.linspace(0, L, max(1, int(np.ceil(L / ruas))) + 1)
        for a, b, la, lb in ((sisi, lain, lebar, tebal), (-sisi, -lain, lebar, tebal), (lain, -sisi, tebal, lebar), (-lain, sisi, tebal, lebar)):
            # muka menghadap b, merentang a
            v0, u0 = self._baris()
            guna = min(1.0, la / 0.08)
            f = lambda u, v, v0=v0, u0=u0, la=la, guna=guna: np.stack([u / KAYU + u0, v0 + (0.14 + 0.72 * guna * (v / la + 0.5)) / BARIS], -1)
            arah = a if np.cross(d, a) @ b > 0 else -a
            self.petak(bahan, p + b * lb / 2, d, arah, us, (-la / 2, la / 2), f, warna)
        if hujung:
            for o, t in ((p, -d), (q, d)):
                a = sisi if np.cross(sisi, lain) @ t > 0 else -sisi
                f = lambda u, v: np.stack([u / KAYU + 0.3, v / KAYU + MULA_BARIS + 0.03], -1)
                self.petak(bahan, o, a, lain, (-lebar / 2, lebar / 2), (-tebal / 2, tebal / 2), f, warna * [0.7, 0.7, 0.7, 1])

    def papan(self, asal, A, B, la, lb, tebal, warna=MENTAH, bahan='papan', langkah=0.6, tepi=True):
        """Kepingan rata daripada beberapa papan yang memanjang ke arah A. asal: sudut pada muka hadapan, yang menghadap A x B."""
        asal, A, B = np.asarray(asal, float), satuan(A), satuan(B)
        N, (v0, u0) = np.cross(A, B), self._baris()
        f = lambda u, v: np.stack([u / KAYU + u0, v0 - v / KAYU], -1)
        us, vs = np.linspace(0, la, max(1, round(la / langkah)) + 1), np.linspace(0, lb, max(1, round(lb / langkah)) + 1)
        self.petak(bahan, asal, A, B, us, vs, f, warna)
        self.petak(bahan, asal - N * tebal + A * la, -A, B, us, vs, f, warna)
        if not tepi:
            return
        t = asal - N * tebal / 2
        g = lambda u, v: np.stack([u / KAYU + u0, MULA_BARIS + (0.5 + v / 0.3) / BARIS], -1)
        for o, a, b, L in ((t, A, N, la), (t + B * lb + A * la, -A, N, la), (t + B * lb, -B, N, lb), (t + A * la, B, N, lb)):
            self.petak(bahan, o, a, b, (0, L), (-tebal / 2, tebal / 2), g, warna * [0.8, 0.8, 0.8, 1])

    # ---------- dinding ----------
    def dinding(self, asal, U, lebar, tinggi, warna, bukaan=(), bahan='papan', baring=True):
        """Dinding papan yang menghadap U x atas. bukaan: (u0, u1, v0, v1)."""
        us, vs = [0, 0.08, 0.17, lebar - 0.17, lebar - 0.08, lebar], [0, 0.13, 0.22, tinggi - 0.22, tinggi - 0.13, tinggi]
        for u0, u1, v0, v1 in bukaan:
            us += [u0 - 0.2, u0 - 0.1, u0, u1, u1 + 0.1, u1 + 0.2]
            vs += [v0 - 0.1, v0, v1, v1 + 0.1]
        isi = lambda s, had: np.unique(np.clip(np.concatenate([s, *(np.linspace(a, b, int(np.ceil((b - a) / 0.55)) + 1) for a, b in zip(sorted(s)[:-1], sorted(s)[1:]) if b - a > 0.55)]), 0, had))
        a, b = self.r.uniform(), self.r.integers(BARIS) / BARIS
        f = (lambda u, v: np.stack([u / KAYU + a, b - v / KAYU], -1)) if baring else (lambda u, v: np.stack([v / KAYU + a, u / KAYU + b], -1))
        self.petak(bahan, asal, U, ATAS, isi(us, lebar), isi(vs, tinggi), f, warna, bukaan)

    def daun(self, engsel, arah, lebar, tinggi, warna):
        """Satu daun tingkap atau pintu daripada papan tegak, dengan dua kayu melintang. engsel: bucu bawah pada engsel."""
        engsel, arah = np.asarray(engsel, float), satuan(arah)
        N = np.cross(arah, ATAS)
        self._tegak(engsel, arah, N, lebar, tinggi, warna)
        for h in (0.16, 0.84):
            for s in (1, -1):
                o = engsel + ATAS * tinggi * h + N * 0.027 * s
                self.kayu(o + arah * 0.04, o + arah * (lebar - 0.04), 0.085, 0.024, ATAS, warna, ruas=2)

    def _tegak(self, o, arah, N, lebar, tinggi, warna, t=0.03):
        a, b = self.r.uniform(), self.r.integers(BARIS) / BARIS + MULA_BARIS
        f = lambda u, v: np.stack([v / KAYU + a, u / KAYU + b], -1)
        vs = np.linspace(0, tinggi, 3)
        self.petak('papan', o + N * t / 2, arah, ATAS, (0, lebar), vs, f, warna)
        self.petak('papan', o - N * t / 2 + arah * lebar, -arah, ATAS, (0, lebar), vs, f, warna)
        for p, A in ((o, N), (o + arah * lebar, -N)):
            self.petak('papan', p, A, ATAS, (-t / 2, t / 2), (0, tinggi), f, warna * [0.8, 0.8, 0.8, 1])
        for p, B in ((o, N), (o + ATAS * tinggi, -N)):
            self.petak('papan', p, arah, B, (0, lebar), (-t / 2, t / 2), f, warna * [0.8, 0.8, 0.8, 1])

    def tingkap(self, asal, U, u0, u1, v0, v1, warna, buka=(120, 120), jeriji=0):
        """Bingkai, ambang dan dua daun tingkap. buka: sudut daun kiri dan kanan dalam darjah, 0 = tertutup."""
        asal, U = np.asarray(asal, float), satuan(U)
        N = np.cross(U, ATAS)
        K = lambda u, v, n: asal + U * u + ATAS * v + N * n
        for u in (u0 - 0.045, u1 + 0.045):
            self.kayu(K(u, v0 - 0.02, -0.02), K(u, v1 + 0.02, -0.02), 0.09, 0.13, U, warna)
        self.kayu(K(u0 - 0.12, v1 + 0.045, -0.02), K(u1 + 0.12, v1 + 0.045, -0.02), 0.09, 0.14, ATAS, warna)
        self.kayu(K(u0 - 0.14, v0 - 0.035, 0.0), K(u1 + 0.14, v0 - 0.035, 0.0), 0.07, 0.2, ATAS, warna)
        for k in range(jeriji):
            u = u0 + (u1 - u0) * (k + 1) / (jeriji + 1)
            self.kayu(K(u, v0, -0.03), K(u, v1, -0.03), 0.03, 0.03, U, warna, ruas=2, hujung=False)
        l = (u1 - u0) / 2 - 0.005
        for s, e, sudut in ((1, u0, buka[0]), (-1, u1, buka[1])):
            a = np.radians(sudut)
            self.daun(K(e, v0 + 0.01, 0.06), U * s * np.cos(a) + N * np.sin(a), l, v1 - v0 - 0.02, warna)

    # ---------- batu ----------
    def _prisma(self, x, z, y0, y1, a, c, warna, atas=False, bawah=False):
        """Tiang empat segi dengan bucu yang ditumpulkan c meter."""
        s = np.array([(a, -a + c), (a, a - c), (a - c, a), (-a + c, a), (-a, a - c), (-a, -a + c), (-a + c, -a), (a - c, -a)])
        ys = np.linspace(y0, y1, max(1, int(np.ceil((y1 - y0) / 0.25))) + 1)
        for i in range(8):
            p, q = s[i], s[(i + 1) % 8]
            U = np.array([p[0] - q[0], 0, p[1] - q[1]])
            L = np.linalg.norm(U)
            self.petak('batu', (x + q[0], 0, z + q[1]), U / L, ATAS, (0, L), ys, lambda u, v: np.stack([u, v], -1), warna)
        for ada, y, arah in ((atas, y1, -1), (bawah, y0, 1)):
            if ada:
                k = [(0, i, i + 1) if arah > 0 else (0, i + 1, i) for i in range(1, 7)]
                self.tambah('batu', np.c_[x + s[:, 0], np.full(8, y), z + s[:, 1]], (0, -arah, 0), s, k, warna)

    def tiang_batu(self, x, z, tinggi, a=0.17):
        w = BATU * np.r_[np.full(3, self.r.uniform(0.86, 1.0)), 1]
        self._prisma(x, z, -0.05, 0.11, a + 0.06, 0.02, w, atas=True)
        self._prisma(x, z, 0.11, tinggi - 0.13, a, 0.025, w)
        self._prisma(x, z, tinggi - 0.13, tinggi, a + 0.07, 0.02, w, atas=True, bawah=True)

    # ---------- zink ----------
    def lereng(self, asal, U, naik, lebar, panjang, had=None, keping=1.9, tindih=0.16, karat=0.15):
        """Satu lereng bumbung zink. asal: bucu bawah kiri; U: sepanjang cucur; naik: ke atas lereng. had(u) -> (v0, v1).
        Kepingan disusun berlapis, dan barisan paling bawah benar-benar beralun supaya tepinya kelihatan seperti zink."""
        asal, U, naik = np.asarray(asal, float), satuan(U), satuan(naik)
        N, had = np.cross(U, naik), had or (lambda u: (0, panjang))
        amp, pic = 0.011, ZINK / GELOMBANG
        w, baris, v = 0.68, 0, 0.0
        while v < panjang - 0.05:
            v1 = min(v + keping, panjang)
            for k in range(int(np.ceil(lebar / w))):
                u0, u1 = k * w, min(k * w + w + 0.05, lebar)
                n = max(2, int(round((u1 - u0) / pic * 4))) if baris == 0 else 8
                us = np.linspace(u0, u1, n + 1)
                bawah, atas = np.array([had(u) for u in us]).T
                a, b = np.maximum(bawah, v), np.minimum(atas, v1)
                b = np.maximum(a, b)
                if (b - a).max() < 1e-3:
                    continue
                angkat = 0.006 + 0.022 * (1 - (np.stack([a, b], 1) - v) / keping) + 0.004 * self.r.uniform(-1, 1) + 0.004 * (k % 2)
                alun = -np.sin(2 * np.pi * us / pic) * amp if baris == 0 else np.zeros(len(us))
                P = asal + us[:, None, None] * U + np.stack([a, b], 1)[..., None] * naik + (angkat + alun[:, None])[..., None] * N
                geser = self.r.integers(GELOMBANG) / GELOMBANG, self.r.uniform()
                uv = np.stack([np.repeat((us / ZINK + geser[0])[:, None], 2, 1), -np.stack([a, b], 1) / ZINK + geser[1]], -1)
                i = np.arange(len(us) - 1) * 2
                q = np.concatenate([np.stack([i, i + 2, i + 3], -1), np.stack([i, i + 3, i + 1], -1)])
                terang = self.r.uniform(0.72, 1.0)
                warna = np.r_[np.full(3, terang) * [1.0, 0.99, 0.95], np.clip(karat + self.r.normal(0, 0.12), 0, 0.7)]
                warna = np.broadcast_to(warna, (len(us) * 2, 4)).copy()
                warna[0::2, 3] += 0.14                               # karat bermula di hujung bawah setiap keping
                self.tambah('zink', P.reshape(-1, 3), N, uv.reshape(-1, 2), q, warna)
            v, baris = v + keping - tindih, baris + 1

    def rabung(self, p, q, N1, N2, lebar=0.17, karat=0.25):
        """Penutup zink sepanjang rabung dari p ke q, dilipat di atas dua lereng yang normalnya N1 dan N2."""
        p, q = np.asarray(p, float), np.asarray(q, float)
        d, L = satuan(q - p), np.linalg.norm(q - p)
        us = np.linspace(0, L, max(1, int(L / 1.2)) + 1)
        for N, lain in ((N1, N2), (N2, N1)):
            N = satuan(N)
            s = np.cross(N, d)
            s = s if s @ satuan(lain) < 0 else -s                    # menuruni lereng, menjauhi lereng yang lain
            a, o = (d, p) if np.cross(d, s) @ N > 0 else (-d, q)
            f = lambda u, v: np.stack([0.25 / GELOMBANG + v * 0.02, u / ZINK], -1)
            self.petak('zink', o + ATAS * 0.035, a, s, us, (0, lebar), f, np.array([0.85, 0.84, 0.8, karat]))

    # ---------- atap ----------
    def atap(self, asal, U, naik, lebar, panjang, baris=0.20, langkah=0.21, tebal=0.030, lumut=0.2):
        """Satu lereng atap daun: barisan yang bertindih, setiap satu dengan hujung daun yang tidak rata. asal, U dan naik seperti lereng()."""
        asal, U, naik = np.asarray(asal, float), satuan(U), satuan(naik)
        N, v = np.cross(U, naik), -0.05
        while v < panjang - 0.04:
            us = np.linspace(0, lebar, max(2, int(lebar / langkah)) + 1)
            us[1:-1] += self.r.uniform(-0.05, 0.05, len(us) - 2)
            tepi = v + self.r.uniform(-0.055, 0.055, len(us)) + 0.02 * np.sin(us * 1.7 + self.r.uniform(0, 6))
            atas = np.full(len(us), min(v + baris * 1.7, panjang))
            angkat = tebal + self.r.uniform(-0.008, 0.014, len(us))
            P = asal + us[:, None, None] * U + np.stack([tepi + 0.05, tepi, atas], 1)[..., None] * naik + np.stack([angkat * 0.1, angkat, np.full(len(us), 0.004)], 1)[..., None] * N
            geser = self.r.uniform(0, 1, 2)
            uv = np.stack([np.repeat((us / ATAP + geser[0])[:, None], 3, 1), -np.stack([tepi - 0.08, tepi, atas], 1) / ATAP + geser[1]], -1)
            i = np.arange(len(us) - 1) * 3
            q = np.concatenate([np.stack([i + a, i + 3 + a, i + 4 + a], -1) for a in (0, 1)] + [np.stack([i + a, i + 4 + a, i + 1 + a], -1) for a in (0, 1)])
            w = np.ones((len(us), 3, 4))
            w[..., :3] *= (self.r.uniform(0.82, 1.08) * self.r.uniform(0.9, 1.08, (len(us), 1)))[..., None] * np.array([0.62, 1.0, 0.78])[None, :, None]
            w[..., 3] = np.clip(lumut + self.r.normal(0, 0.15, (len(us), 1)), 0, 1)
            nn = np.stack([np.tile(satuan(-naik + N * 0.2), (len(us), 1)), np.tile(satuan(N - naik * 0.25), (len(us), 1)), np.tile(N, (len(us), 1))], 1)
            self.tambah('atap', P.reshape(-1, 3), nn.reshape(-1, 3), uv.reshape(-1, 2), q, np.clip(w, 0, 1).reshape(-1, 4))
            v += baris
        # permukaan bawah, dilihat dari serambi
        self.petak('atap', asal + U * lebar - N * 0.012, -U, naik, (0, lebar / 2, lebar), (0.03, panjang / 2, panjang), lambda u, v: np.stack([u / ATAP, -v / ATAP], -1), np.array([0.5, 0.5, 0.5, 0]))

    def perabung(self, p, q, N1, N2, lebar=0.34):
        """Perabung atap daun: lapisan yang dilipat di atas rabung."""
        p, q = np.asarray(p, float), np.asarray(q, float)
        d, L = satuan(q - p), np.linalg.norm(q - p)
        us = np.linspace(0, L, int(L / 0.24) + 1)
        for N, lain in ((satuan(N1), satuan(N2)), (satuan(N2), satuan(N1))):
            s = np.cross(N, d)
            s = s if s @ lain < 0 else -s
            a, o = (d, p) if np.cross(d, s) @ N > 0 else (-d, q)
            tepi = lebar + self.r.uniform(-0.05, 0.05, len(us))
            P = o + us[:, None, None] * a + np.stack([np.zeros(len(us)), tepi], 1)[..., None] * s + np.array([0.075, 0.055])[None, :, None] * np.stack([np.tile(satuan(N + lain), (len(us), 1)), np.tile(N, (len(us), 1))], 1)
            uv = np.stack([np.repeat((us / ATAP)[:, None], 2, 1), np.stack([np.zeros(len(us)), tepi], 1) / ATAP + 0.4], -1)
            i = np.arange(len(us) - 1) * 2
            q_ = np.concatenate([np.stack([i, i + 2, i + 3], -1), np.stack([i, i + 3, i + 1], -1)])
            self.tambah('atap', P.reshape(-1, 3), N, uv.reshape(-1, 2), q_, np.array([0.95, 0.92, 0.9, 0.15]))

    # ---------- bulat ----------
    def silinder(self, bahan, p, q, r0, r1, n=10, warna=MENTAH, hujung=(True, True), warna_hujung=None, ruas=0.6, tak_rata=0.0, profil=None):
        """Batang bulat dari p ke q. profil: senarai (t, jejari) menggantikan r0 dan r1; tak_rata: bahagian jejari yang rawak."""
        p, q = np.asarray(p, float), np.asarray(q, float)
        L, d = np.linalg.norm(q - p), satuan(q - p)
        a = satuan(np.cross(d, (1, 0, 0) if abs(d[0]) < 0.8 else (0, 0, 1)))
        b = np.cross(d, a)
        ts, js = (np.linspace(0, 1, max(1, int(np.ceil(L / ruas))) + 1), None) if profil is None else (np.array([t for t, _ in profil]), np.array([j for _, j in profil]))
        js = r0 + (r1 - r0) * ts if js is None else js
        sudut = np.linspace(0, 2 * np.pi, n + 1)
        lekuk = 1 + tak_rata * self.r.uniform(-1, 1, (len(ts), n + 1)) + tak_rata * np.sin(sudut * 2 + self.r.uniform(0, 6))
        lekuk[:, -1] = lekuk[:, 0]
        cs, sn = np.cos(sudut), np.sin(sudut)
        R = js[:, None] * lekuk
        P = p + (ts * L)[:, None, None] * d + (R * cs)[..., None] * a + (R * sn)[..., None] * b
        cerun = np.gradient(js, ts * L) if len(ts) > 1 else np.zeros(len(ts))
        nn = cs[None, :, None] * a + sn[None, :, None] * b - cerun[:, None, None] * d
        nn = np.broadcast_to(nn, P.shape) / np.linalg.norm(np.broadcast_to(nn, P.shape), axis=-1, keepdims=True)
        rmax = max(js.max(), 1e-3)
        geser = self.r.uniform(0, 1, 2)
        if bahan == 'papan':                                                  # urat kayu di sepanjang batang, dalam satu papan sahaja
            baris = MULA_BARIS + self.r.integers(BARIS) / BARIS
            uv = np.stack(np.broadcast_arrays((ts * L)[:, None] / KAYU + geser[0], baris + (0.14 + 0.72 * np.abs(sudut / np.pi - 1)) / BARIS), -1)
        else:
            t = {'kulit': KULIT, 'besi': ZINK}[bahan]
            putar = max(1, round(2 * np.pi * rmax / t * 2)) / 2 if bahan == 'kulit' else 2 * np.pi * rmax / t
            uv = np.stack(np.broadcast_arrays(sudut / (2 * np.pi) * putar + geser[0], (ts * L)[:, None] / t + geser[1]), -1)
        m = n + 1
        i, j = np.meshgrid(np.arange(len(ts) - 1), np.arange(n), indexing='ij')
        k = (i * m + j).reshape(-1)
        muka = np.concatenate([np.stack([k, k + 1, k + m + 1], -1), np.stack([k, k + m + 1, k + m], -1)])
        self.tambah(bahan, P.reshape(-1, 3), nn.reshape(-1, 3), uv.reshape(-1, 2), muka, warna)
        for ada, c, arah in ((hujung[0], 0, -1), (hujung[1], -1, 1)):
            if not ada or js[c] < 1e-3:
                continue
            tepi = P[c, :-1]
            pusat = tepi.mean(0)
            t = np.concatenate([[pusat], tepi])
            f = [(0, x + 1, (x + 1) % n + 1) if arah > 0 else (0, (x + 1) % n + 1, x + 1) for x in range(n)]
            # bagi kulit: uv ialah jarak dari pusat, supaya gelang tahunan boleh dilukis
            rel = np.stack([(t - pusat) @ a, (t - pusat) @ b], -1)
            uvh = rel if bahan == 'kulit' else rel / (KAYU if bahan == 'papan' else ZINK) + geser
            self.tambah(bahan, t, d * arah, uvh, f, warna if warna_hujung is None else warna_hujung)

    # ---------- bilik dalam ----------
    def bilik(self, x0, x1, y0, y1, z0, z1, lampu, sekat=(), perabot=()):
        """Bilik sebenar yang diterangi lampu minyak, dilihat melalui tingkap. Cahayanya dibakar; bahannya tidak menerima lampu lain."""
        def warna(P, N):
            e = np.full(len(P), 0.035)
            for l in np.asarray(lampu, float):
                v = l - P
                d2 = (v * v).sum(1)
                e += 0.75 * np.maximum((v @ N) / np.sqrt(d2), 0) / (d2 + 0.35)
            return np.c_[np.clip(e, 0, 1)[:, None] * [1.0, 0.60, 0.27], np.ones(len(P))]

        def muka(o, U, V, lu, lv, lubang=(), tua=1.0):
            o, U, V = (np.asarray(q, float) for q in (o, U, V))
            us, vs = np.linspace(0, lu, int(np.ceil(lu / 0.5)) + 1), np.linspace(0, lv, int(np.ceil(lv / 0.5)) + 1)
            us, vs = np.concatenate([us, *[l[:2] for l in lubang]]), np.concatenate([vs, *[l[2:] for l in lubang]])
            self.petak('dalam', o, U, V, us, vs, lambda u, v: np.stack([u / KAYU, -v / KAYU], -1), MENTAH, lubang)
            s = self.isi['dalam']
            s['warna'][-1] = warna(s['titik'][-1], np.cross(U, V)) * [tua, tua, tua, 1]
        X, Y, Z = np.eye(3)
        lx, ly, lz = x1 - x0, y1 - y0, z1 - z0
        muka((x0, y0, z0), X, Y, lx, ly)
        muka((x1, y0, z1), -X, Y, lx, ly)
        muka((x0, y0, z1), -Z, Y, lz, ly)
        muka((x1, y0, z0), Z, Y, lz, ly)
        muka((x0, y0, z1), X, -Z, lx, lz, tua=0.8)
        muka((x0, y1, z0), X, Z, lx, lz, tua=0.7)
        for x, pz0, pz1 in sekat:                                    # dinding pemisah dengan satu pintu
            muka((x, y0, z0), Z, Y, lz, ly, [(pz0 - z0, pz1 - z0, 0, 2.0)])
            muka((x, y0, z1), -Z, Y, lz, ly, [(z1 - pz1, z1 - pz0, 0, 2.0)])
        for a0, a1, b0, b1, c0, c1, tua in perabot:
            o, w, h, d = np.array([a0, b0, c0]), a1 - a0, b1 - b0, c1 - c0
            muka(o + Z * d, X, Y, w, h, tua=tua)
            muka(o + X * w, -X, Y, w, h, tua=tua)
            muka(o, Z, Y, d, h, tua=tua)
            muka(o + X * w + Z * d, -Z, Y, d, h, tua=tua)
            muka(o + Y * h + Z * d, X, -Z, w, d, tua=tua)

    # ---------- siap ----------
    def bayang(self, sinar=40, jauh=1.3, tanpa=('dalam', 'tanda', 'tutup')):
        """Bahagian cahaya sekeliling yang sampai ke setiap bucu."""
        P, F, n = [], [], 0
        for nama, s in self.isi.items():
            if nama in tanpa:
                continue
            t = np.concatenate(s['titik'])
            P.append(t)
            F.append(np.concatenate(s['muka']) + n)
            n += len(t)
        P.append(np.array([(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60)], float))
        F.append(np.array([(0, 2, 1), (0, 3, 2)]) + n)
        pokok = BVHTree.FromPolygons([tuple(p) for p in np.concatenate(P)], [tuple(int(i) for i in f) for f in np.concatenate(F)])
        r = np.random.default_rng(3)
        k = np.arange(sinar) + 0.5
        arah = np.c_[np.sqrt(k / sinar) * np.cos(k * 2.399963), np.sqrt(k / sinar) * np.sin(k * 2.399963), np.sqrt(1 - k / sinar)]
        for nama, s in self.isi.items():
            t, m = np.concatenate(s['titik']), np.concatenate(s['normal'])
            ao = np.ones(len(t))
            if nama not in tanpa:
                for i, (p, nn) in enumerate(zip(t, m)):
                    b = satuan(np.cross(nn, (0, 1, 0) if abs(nn[1]) < 0.9 else (1, 0, 0)))
                    a = r.uniform(0, 6.283)
                    c = np.cross(nn, b)
                    b, c = b * np.cos(a) + c * np.sin(a), c * np.cos(a) - b * np.sin(a)
                    D = arah[:, :1] * b + arah[:, 1:2] * c + arah[:, 2:] * nn
                    o = Vector(p + nn * (0.06 if nama == 'zink' else 0.012))     # kepingan zink bertindih rapat
                    gelap = 0.0
                    for d in D:
                        j = pokok.ray_cast(o, Vector(d), jauh)[3]
                        if j is not None:
                            gelap += (1 - j / jauh) ** 0.7
                    ao[i] = 1 - gelap / sinar
            s['ao'] = ao

    def tulis(self, fail, nama_model):
        blok, pandang, capai, jala, nod, bahan, imej = bytearray(), [], [], [], [], [], []

        def simpan(data, sasar=None):
            while len(blok) % 4:
                blok.append(0)
            pandang.append({'buffer': 0, 'byteOffset': len(blok), 'byteLength': len(data), **({'target': sasar} if sasar else {})})
            blok.extend(data)
            return len(pandang) - 1

        def capaian(a, jenis, komponen, sasar=34962, **lain):
            capai.append({'bufferView': simpan(a.tobytes(), sasar), 'componentType': komponen, 'count': len(a), 'type': jenis, **lain})
            return len(capai) - 1
        jumlah = 0
        for nama, s in self.isi.items():
            t, m, uv, w, r, f = (np.concatenate(s[k]) for k in ('titik', 'normal', 'uv', 'warna', 'rawak', 'muka'))
            t = t.astype('<f4')
            a = {'POSITION': capaian(t, 'VEC3', 5126, min=t.min(0).tolist(), max=t.max(0).tolist()), 'NORMAL': capaian(m.astype('<f4'), 'VEC3', 5126), 'TEXCOORD_0': capaian(uv.astype('<f4'), 'VEC2', 5126),
                 'TEXCOORD_1': capaian(np.c_[s.get('ao', np.ones(len(t))), r].astype('<f4'), 'VEC2', 5126), 'COLOR_0': capaian((np.clip(w, 0, 1) * 65535 + 0.5).astype('<u2'), 'VEC4', 5123, normalized=True)}
            i = capaian(f.astype('<u4').reshape(-1), 'SCALAR', 5125, 34963)
            b = {'name': nama, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.85}}
            if nama in self.gambar:
                imej.append({'bufferView': simpan(self.gambar[nama]), 'mimeType': 'image/png'})
                b['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(imej) - 1}
            bahan.append(b)
            jala.append({'name': nama, 'primitives': [{'attributes': a, 'indices': i, 'material': len(bahan) - 1}]})
            nod.append({'name': nama, 'mesh': len(jala) - 1})
            jumlah += len(f)
            print(f'  {nama}: {len(t)} bucu, {len(f)} segi tiga')
        while len(blok) % 4:
            blok.append(0)
        j = {'asset': {'version': '2.0', 'generator': 'tukang.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nod)))}], 'nodes': nod, 'meshes': jala, 'materials': bahan, 'accessors': capai, 'bufferViews': pandang, 'buffers': [{'byteLength': len(blok)}],
             **({'images': imej, 'textures': [{'source': i, 'sampler': 0} for i in range(len(imej))], 'samplers': [{'wrapS': 33071, 'wrapT': 33071}]} if imej else {})}
        t = json.dumps(j, separators=(',', ':')).encode()
        t += b' ' * (-len(t) % 4)
        fail.parent.mkdir(parents=True, exist_ok=True)
        fail.write_bytes(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(t) + 8 + len(blok)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blok), b'BIN\0') + bytes(blok))
        print(nama_model, 'segi tiga', jumlah)
