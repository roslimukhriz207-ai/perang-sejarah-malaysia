"""Pokok getah, pokok hutan, kelapa, paku pakis dan belukar untuk Bukit Kepong, serta gambar jauhnya.

Setiap jenis mempunyai jala penuh (batang dan daun) dan lapan gambar yang diambil dari sekelilingnya. Pokok yang jauh dilukis
sebagai gambar itu sahaja (percubaan/js/pokok.js). Rumpun rumput dalam rumput.glb juga mendapat gambar jauh.
Paksi: y ke atas, meter, asal di tanah. COLOR_0 membawa warna dan bayang tajuk; normal daun menghala keluar dari tajuk.

Jalankan selepas daunan.py dan rumput.py: python alat/model/pokok.py
Hasil: binaan/model/pokok.glb, jauh-warna.png, jauh-normal.png dan percubaan/js/petak-pokok.json
"""
import json
import struct
from concurrent.futures import ProcessPoolExecutor

import bpy  # noqa: F401  mesti sebelum mathutils (tukang)
import numpy as np
from PIL import Image

import badan
import tekstur as T
from daunan import PETAK
from tukang import Bina, satuan

KELUAR, SUMBER = badan.KERJA.parent, badan.AKAR / 'binaan/sumber/polyhaven'
ATAS = np.array([0.0, 1.0, 0.0])
KULIT = {'batang': ('bark_platanus_diff.jpg', 1.1), 'kelapa': ('palm_tree_bark_diff.jpg', 0.9)}   # gambar kulit dan lebarnya dalam meter


def silang(d, r):
    a = np.cross(d, r.normal(0, 1, 3))
    return satuan(a)


class Pokok(Bina):
    """Setiap keping dimasukkan ke dalam satu bahan: batang (kulit berulang) atau daun (gambar ranting)."""

    def dahan(self, bahan, garis, jejari, n, warna, profil=None, lebar=1.1):
        """Tiub di sepanjang garis. jejari: satu nilai bagi setiap titik. profil(sudut, tinggi) -> pekali jejari."""
        garis, jejari = np.asarray(garis, float), np.asarray(jejari, float)
        arah = np.gradient(garis, axis=0); arah /= np.linalg.norm(arah, axis=1, keepdims=True)
        x = satuan(np.cross(arah[0], [0.13, 0.2, 1.0])); titik, normal, uv = [], [], []
        panjang = np.r_[0, np.cumsum(np.linalg.norm(np.diff(garis, axis=0), axis=1))]
        bulat = max(1, round(2 * np.pi * jejari[0] / lebar))                       # gambar kulit berulang penuh di sekeliling batang
        for i, p in enumerate(garis):
            x = satuan(x - arah[i] * (x @ arah[i])); y = np.cross(arah[i], x)
            for j in range(n + 1):
                a = 2 * np.pi * j / n
                k = jejari[i] * (profil(a, p[1]) if profil else 1)
                d = np.cos(a) * x + np.sin(a) * y
                titik.append(p + d * k); normal.append(d); uv.append((j / n * bulat, panjang[i] / lebar))
        muka = [t for i in range(len(garis) - 1) for j in range(n) for t in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1), (i * (n + 1) + j, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]
        titik = np.array(titik)
        w = np.array([np.r_[warna(p), 1] for p in titik])
        if profil:                                                                 # normal mengikut banir
            N = np.zeros((len(titik), 3)); f = np.array(muka); fn = np.cross(titik[f[:, 1]] - titik[f[:, 0]], titik[f[:, 2]] - titik[f[:, 0]])
            for k in range(3):
                np.add.at(N, f[:, k], fn)
            N = N.reshape(len(garis), n + 1, 3); N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]; normal = N.reshape(-1, 3)
            normal = normal / np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
        self.tambah(bahan, titik, np.array(normal), np.array(uv), muka, w)

    def kad(self, petak, pangkal, arah, sisi, tinggi, lebar, warna, tajuk, lentur=0.12, bucu=0.35):
        """Satu ranting: kad 2 x 1 yang melengkung. tajuk(p) -> (normal keluar, cahaya)."""
        x, y, l, t = PETAK[petak]
        arah, sisi = satuan(arah), satuan(sisi - arah * (sisi @ arah)); depan = np.cross(sisi, arah)
        titik, uv = [], []
        for v in (0, 0.5, 1):
            for u in (0, 1):
                titik.append(pangkal + arah * tinggi * v * (1 - 0.1 * v) + sisi * lebar * (u - 0.5) + depan * tinggi * lentur * (4 * v * (1 - v)))
                uv.append((x + l * (0.02 + 0.96 * u), y + t * (0.985 - 0.97 * v)))
        titik = np.array(titik); q = [tajuk(p) for p in titik]
        d = depan if depan @ q[2][0] > 0 else -depan
        normal = np.array([satuan((1 - bucu) * n + bucu * d) for n, _ in q])
        self.tambah('daun', titik, normal, np.array(uv), [(0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4)], np.array([np.r_[np.array(warna) * c, 1] for _, c in q]))

    def bola(self, p, r, warna, n=7):
        titik = [(np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)) for a in np.linspace(0, np.pi, 5) for b in np.linspace(0, 2 * np.pi, n + 1)]
        muka = [t for i in range(4) for j in range(n) for t in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1), (i * (n + 1) + j, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]
        titik = np.array(titik); x, y, l, t = PETAK['polos']
        self.tambah('daun', p + titik * r, titik, np.tile((x + l / 2, y + t / 2), (len(titik), 1)), muka, np.c_[np.array(warna) * (0.55 + 0.45 * (titik[:, 1:2] * 0.5 + 0.5)) * 2, np.ones(len(titik))])


def bezier(a, b, c, n):
    u = np.linspace(0, 1, n)[:, None]
    return (1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c


def tajuk_bulat(pusat, jejari, gelap=0.30):
    """Normal keluar dari tajuk berbentuk telur, dan cahaya yang berkurang ke dalam dan ke bawah."""
    pusat, jejari = np.asarray(pusat, float), np.asarray(jejari, float)

    def f(p):
        d = (p - pusat) / jejari
        k = np.linalg.norm(d)
        cahaya = gelap + (1 - gelap) * np.clip((k - 0.25) / 0.75, 0, 1) ** 1.2 * (0.72 + 0.28 * np.clip(d[1] + 0.3, -1, 1))
        return satuan(d / jejari + 0.25 * ATAS / jejari[1] + 1e-6), min(cahaya, 1)
    return f


def getah(benih):
    """Pokok getah kira-kira 9.5 m: batang lurus, bercabang pada 2.6 m, dengan panel torehan dan mangkuk susu."""
    k = Pokok(benih); r = k.r
    H, condong = 2.6 + r.uniform(0, 0.5), r.normal(0, 0.10, 2)
    batang = np.array([[condong[0] * u ** 1.5, -0.15 + (H + 0.15) * u, condong[1] * u ** 1.5] for u in np.linspace(0, 1, 9)])
    kelabu = lambda p: np.array([1.45, 1.56, 1.62]) * (0.62 + 0.38 * np.clip(p[1] / 0.35, 0, 1)) * (1 if p[1] < 3 else 0.72)
    jejari = 0.135 * (1 - 0.22 * np.linspace(0, 1, 9)) * (1 + 0.55 * np.exp(-np.maximum(batang[:, 1], 0) / 0.16))
    k.dahan('batang', batang, jejari, 12, kelabu)
    puncak, hujung = batang[-1], []
    m = 4
    for i in range(m):
        a = 2 * np.pi * (i + r.uniform(-0.18, 0.18)) / m
        luar = np.array([np.cos(a), 0, np.sin(a)]); jauh, naik = r.uniform(1.2, 1.75), r.uniform(3.6, 4.7)
        if i == 0:
            jauh, naik = 0.35, 5.0
        c = puncak + luar * jauh + ATAS * naik
        g = bezier(puncak - ATAS * 0.12, puncak + luar * jauh * 0.75 + ATAS * naik * 0.35, c, 8)
        k.dahan('batang', g, np.linspace(0.085, 0.028, 8), 7, kelabu)
        hujung.append((g[-1], g[-1] - g[-2]))
        for f in (3, 4, 5, 6):                                                     # dahan kedua
            b = a + r.choice((-1, 1)) * r.uniform(0.6, 1.5)
            d = np.array([np.cos(b), 0, np.sin(b)]); s = r.uniform(1.0, 1.7) * (1.1 - 0.08 * f)
            e = g[f] + d * s + ATAS * s * r.uniform(0.35, 0.95)
            h = bezier(g[f], g[f] + d * s * 0.6 + ATAS * 0.05, e, 5)
            k.dahan('batang', h, np.linspace(0.036, 0.013, 5), 5, kelabu)
            hujung += [(h[-1], h[-1] - h[-2]), (h[3], h[3] - h[2])]
    P = np.array([p for p, _ in hujung]); pusat = (P.min(0) + P.max(0)) / 2; pusat[1] -= 0.25
    tajuk = tajuk_bulat(pusat, (P.max(0) - P.min(0)) / 2 + np.array([0.85, 0.9, 0.85]))
    for i in range(330):
        p, d = hujung[i % len(hujung)] if i < 2.2 * len(hujung) else hujung[r.integers(len(hujung))]
        q = p + r.normal(0, 1, 3) * np.array([0.42, 0.34, 0.42])
        keluar = satuan(satuan(q - pusat) + 0.55 * satuan(d) + 0.45 * ATAS + r.normal(0, 0.38, 3))
        t = r.uniform(0.85, 1.2)
        k.kad(('getah0', 'getah1')[r.integers(2)], q - keluar * 0.35, keluar, silang(keluar, r), t, t * 1.22, np.array([r.uniform(0.92, 1.12), 1, r.uniform(0.85, 1.05)]) * r.uniform(1.0, 1.35), tajuk)
    # panel torehan pada satu sisi batang, 0.35 hingga 1.35 m
    x, y, l, t = PETAK['toreh']; titik, normal, uv = [], [], []
    for v in np.linspace(0, 1, 6):
        h = 1.35 - 1.0 * v; pusat_b = np.array([np.interp(h, batang[:, 1], batang[:, 0]), h, np.interp(h, batang[:, 1], batang[:, 2])]); rj = np.interp(h, batang[:, 1], jejari) + 0.004
        for u in np.linspace(0, 1, 7):
            a = (u - 0.5) * np.pi * 0.98 + np.pi / 2; d = np.array([-np.cos(a), 0, np.sin(a)])
            titik.append(pusat_b + d * rj); normal.append(d); uv.append((x + l * (0.03 + 0.94 * u), y + t * (0.02 + 0.96 * v)))
    muka = [q for i in range(5) for j in range(6) for q in ((i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1), (i * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1))]
    k.tambah('daun', np.array(titik), np.array(normal), np.array(uv), muka, np.r_[1.05, 1.05, 1.05, 1])
    # mangkuk susu di bawah alur, digantung dengan dawai
    a = 0.90 * np.pi * 0.98 / 1 - np.pi * 0.98 / 2 + np.pi / 2; d = np.array([-np.cos(a), 0, np.sin(a)]); rj = np.interp(0.36, batang[:, 1], jejari)
    c = np.array([np.interp(0.36, batang[:, 1], batang[:, 0]), 0.33, np.interp(0.36, batang[:, 1], batang[:, 2])]) + d * (rj + 0.056); x, y, l, t = PETAK['polos']
    titik, normal, warna, n = [], [], [], 9
    for rr, h, w, kel in ((0.028, 0, (0.10, 0.045, 0.025), 1), (0.05, 0.062, (0.16, 0.07, 0.04), 1), (0.044, 0.058, (0.12, 0.055, 0.03), 0), (0.0, 0.043, (0.62, 0.60, 0.52), 0)):
        for j in range(n + 1):
            b = 2 * np.pi * j / n; e = np.array([np.cos(b), 0, np.sin(b)])
            titik.append(c + e * rr + ATAS * h); normal.append(satuan(e + ATAS * -0.3) if kel else ATAS); warna.append(np.r_[np.array(w) * 2, 1])
    muka = [q for i in range(3) for j in range(n) for q in ((i * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1), (i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1))]
    k.tambah('daun', np.array(titik), np.array(normal), np.tile((x + l / 2, y + t / 2), (len(titik), 1)), muka, np.array(warna))
    return k


def hutan(benih, tinggi, lebar, mula):
    """Pokok hutan hujan: batang lurus dengan banir, dan tajuk yang terdiri daripada beberapa gumpalan daun."""
    k = Pokok(benih); r = k.r
    lenggok = r.normal(0, 0.35, 2)
    g = np.array([[lenggok[0] * np.sin(u * 2.2), -0.3 + (tinggi * 0.9 + 0.3) * u, lenggok[1] * np.sin(u * 1.7)] for u in np.r_[0, 0.02, 0.045, 0.08, 0.14, np.linspace(0.22, 1, 9)]])
    jejari = 0.36 * (1 - 0.80 * np.clip(g[:, 1] / tinggi, 0, 1))
    fasa, bil = r.uniform(0, 6), 5
    banir = lambda a, y: 1 + 1.5 * np.exp(-max(y, 0) / 0.62) * max(np.cos((a * bil + fasa)), -0.15) ** 2 * (np.cos(a * bil + fasa) > 0) + 0.25 * np.exp(-max(y, 0) / 0.8)
    kulit = lambda p: np.array([1.12, 1.22, 1.24]) * (0.55 + 0.45 * np.clip(p[1] / 0.8, 0, 1)) * (1 - 0.35 * np.clip((p[1] - mula * tinggi) / 2, 0, 1))
    k.dahan('batang', g, jejari, 20, kulit, banir)
    gumpal = []
    m = 8
    for i in range(m):
        f = mula + (0.95 - mula) * (i / (m - 1)) ** 0.85; a = i * 2.4 + r.normal(0, 0.25)
        p = np.array([np.interp(f * tinggi, g[:, 1], g[:, q]) for q in range(3)]); luar = np.array([np.cos(a), 0, np.sin(a)])
        s = lebar * (0.95 - 0.75 * ((f - mula) / (1 - mula)) ** 1.6) * r.uniform(0.62, 0.85)
        e = p + luar * s + ATAS * (0.55 + 0.25 * s)
        h = bezier(p, p + luar * s * 0.55 + ATAS * 0.2, e, 7)
        k.dahan('batang', h, np.linspace(0.13 * (1.2 - f), 0.03, 7), 6, kulit)
        gumpal.append((e + ATAS * 0.25, np.array([1.0, 0.62, 1.0]) * r.uniform(0.40, 0.52) * lebar))
    gumpal.append((g[-1] + ATAS * 0.4, np.array([1.0, 0.75, 1.0]) * 0.42 * lebar))
    semua_p = np.array([q for q, _ in gumpal]); pusat = semua_p.mean(0) - ATAS * 0.6; besar = tajuk_bulat(pusat, np.ptp(semua_p, axis=0) / 2 + lebar * 0.55, 0.35)
    for q, j in gumpal:
        kecil = tajuk_bulat(q, j * 1.25, 0.34)

        def tajuk(p, kecil=kecil):
            (n1, c1), (n2, c2) = kecil(p), besar(p)
            return satuan(0.65 * n1 + 0.35 * n2), c1 * (0.45 + 0.55 * c2)
        warna = np.array([r.uniform(0.80, 1.05), 1, r.uniform(0.75, 1.0)]) * r.uniform(0.85, 1.15)
        for _ in range(58):
            d = satuan(r.normal(0, 1, 3) * np.array([1, 0.8, 1]) + ATAS * 0.35)
            keluar = satuan(d + 0.35 * ATAS + r.normal(0, 0.35, 3)); t = r.uniform(1.15, 1.75)
            k.kad(('hutan0', 'hutan1')[r.integers(2)], q + d * j * r.uniform(0.35, 0.85) - keluar * 0.4, keluar, silang(keluar, r), t, t * 1.07, warna * r.uniform(0.85, 1.2), tajuk)
    return k


def kelapa(benih):
    """Pokok kelapa kira-kira 10 m: batang melengkung, 24 pelepah, tandan buah."""
    k = Pokok(benih); r = k.r
    n = 14; u = np.linspace(0, 1, n); H = 8.6
    g = np.c_[1.25 * u ** 2.1, -0.2 + (H + 0.2) * u, 0.25 * np.sin(u * 3)]
    jejari = 0.135 * (1 - 0.18 * u) * (1 + 0.85 * np.exp(-np.maximum(g[:, 1], 0) / 0.32))
    k.dahan('kelapa', g, jejari, 11, lambda p: np.array([1.0, 0.97, 0.92]) * (0.55 + 0.45 * np.clip(p[1] / 0.5, 0, 1)) * (1 - 0.35 * np.clip((p[1] - H + 0.8) / 0.8, 0, 1)), lebar=0.9)
    puncak = g[-1]; x, y, l, t = PETAK['pelepah']
    for i in range(26):
        f = i / 25; a = i * 2.39996 + r.normal(0, 0.08)
        mati = i < 2
        naik = -1.05 if mati else np.radians(-28 + 106 * f ** 0.9 + r.normal(0, 4))
        luar = np.array([np.cos(a), 0, np.sin(a)]); L = r.uniform(3.9, 4.5) * (1 - 0.18 * f)
        jatuh = r.uniform(1.0, 1.45) * (1 - 0.35 * f)
        arah0 = luar * np.cos(naik) + ATAS * np.sin(naik); p = puncak + ATAS * 0.12 * f; garis = [p]; d = arah0; m = 7
        for s in range(m):                                                        # pelepah melendut kerana beratnya
            e = np.arcsin(np.clip(d[1], -1, 1)) - jatuh / m * (0.55 + 0.9 * s / m)
            e = max(e, -1.35); d = luar * np.cos(e) + ATAS * np.sin(e); garis.append(garis[-1] + d * L / m)
        garis = np.array(garis); sisi = np.array([-np.sin(a), 0, np.cos(a)]); W = 0.56
        w = np.array([1.9, 1.05, 0.8]) * 0.75 if mati else np.array([1.0, 1.0, 1.0]) * r.uniform(0.85, 1.2) * np.array([1 + 0.25 * f, 1, 1])
        for belah in (-1, 1):
            titik, normal, uv, warna = [], [], [], []
            for s, q in enumerate(garis):
                e = garis[min(s + 1, m)] - garis[max(s - 1, 0)]; atas = satuan(np.cross(e, sisi)); atas = atas if atas[1] > 0 or mati else -atas
                v = s / m; lebar = W * (1 - 0.15 * v)
                for z in (0, 1):
                    titik.append(q + sisi * belah * lebar * z * 0.93 - atas * lebar * z * 0.36)
                    normal.append(satuan(0.62 * satuan(atas + 0.35 * sisi * belah) + 0.38 * satuan(q - puncak + ATAS * 1.2)))
                    uv.append((x + l * (0.005 + 0.99 * v), y + t * (0.5 + 0.485 * z * belah)))
                    warna.append(np.r_[w * (0.45 + 0.55 * min(1, v * 2.4)) * (0.72 + 0.28 * f), 1])
            k.tambah('daun', np.array(titik), np.array(normal), np.array(uv), [q for s in range(m) for q in ((2 * s, 2 * s + 1, 2 * s + 3), (2 * s, 2 * s + 3, 2 * s + 2))], np.array(warna))
    for i in range(9):
        a = i * 2.4; k.bola(puncak + np.array([np.cos(a) * 0.24, -0.22 - 0.13 * (i % 3), np.sin(a) * 0.24]), 0.105, (0.09, 0.11, 0.025) if i % 4 else (0.15, 0.09, 0.035))
    return k


def paku(benih):
    """Serumpun paku pakis setinggi lutut."""
    k = Pokok(benih); r = k.r; x, y, l, t = PETAK['paku']
    for i in range(26):
        a, f = i * 2.39996 + r.normal(0, 0.15), i / 25
        luar, sisi = np.array([np.cos(a), 0, np.sin(a)]), np.array([-np.sin(a), 0, np.cos(a)]); L = r.uniform(0.62, 0.95) * (1 - 0.25 * f)
        e = np.radians(28 + 50 * f + r.normal(0, 6)); p = luar * 0.03 + np.array([r.normal(0, 0.04), -0.02, r.normal(0, 0.04)]); titik, normal, uv, warna = [], [], [], []
        w = np.array([r.uniform(0.9, 1.25), 1, r.uniform(0.8, 1.0)]) * r.uniform(0.9, 1.35)
        for s in range(6):
            v = s / 5; d = luar * np.cos(e) + ATAS * np.sin(e); atas = -luar * np.sin(e) + ATAS * np.cos(e)
            for z in (-1, 1):
                titik.append(p + sisi * z * L * 0.105); normal.append(satuan(atas + 0.4 * ATAS + 0.25 * sisi * z)); uv.append((x + l * (0.5 + 0.49 * z), y + t * (0.99 - 0.98 * v))); warna.append(np.r_[w * (0.32 + 0.68 * v ** 0.7), 1])
            p = p + d * L / 5; e -= 0.30 + 0.10 * v
        k.tambah('daun', np.array(titik), np.array(normal), np.array(uv), [q for s in range(5) for q in ((2 * s, 2 * s + 1, 2 * s + 3), (2 * s, 2 * s + 3, 2 * s + 2))], np.array(warna))
    return k


def belukar(benih):
    """Semak berdaun setinggi 1.1 m."""
    k = Pokok(benih); r = k.r; tajuk = tajuk_bulat((0, 0.40, 0), (0.68, 0.72, 0.68), 0.42)
    for i in range(80):
        a, naik = i * 2.39996, r.uniform(0.15, 1.35); d = np.array([np.cos(a) * np.cos(naik), np.sin(naik), np.sin(a) * np.cos(naik)])
        q = d * np.array([0.55, 0.62, 0.55]) * r.uniform(0.10, 0.75) + ATAS * 0.04; keluar = satuan(d + 0.5 * ATAS + r.normal(0, 0.3, 3)); t = r.uniform(0.34, 0.55)
        k.kad(('hutan0', 'hutan1')[r.integers(2)], q, keluar, silang(keluar, r), t, t * 1.07, np.array([r.uniform(0.85, 1.25), 1, r.uniform(0.75, 1)]) * r.uniform(1.2, 1.7), tajuk)
    return k


# ---------- gambar jauh ----------
LEBAR, TINGGI = 4096, 2048
# nama: lebar dan tinggi petak, bilangan arah, lajur, tempat petak pertama
SUSUN = {'getah0': (384, 512, 8, 8, 0, 0), 'getah1': (384, 512, 8, 8, 0, 512), 'hutan0': (320, 512, 8, 8, 0, 1024), 'hutan1': (320, 512, 8, 8, 0, 1536), 'kelapa0': (384, 512, 8, 4, 2560, 1024),
         'belukar0': (256, 256, 8, 4, 3072, 0), 'paku0': (256, 160, 8, 4, 3072, 512), 'rumpun0': (160, 96, 2, 2, 3072, 864), 'rumpun1': (160, 96, 2, 2, 3392, 864), 'rumpun2': (160, 96, 2, 2, 3712, 864)}


def gambar(fail, saiz):
    return T.linear(np.asarray(Image.open(fail).convert('RGB').resize((saiz, saiz), Image.BOX)) / 255.0)


MATA, JAUH = 1.6, 24.0


def pandang(nama, t, kanan, ke):
    """Kedudukan titik pada satah tegak melalui batang. Pokok yang tinggi dilihat dari mata pemain 24 m jauhnya, jadi tajuknya kelihatan dari bawah
    seperti pokok penuh yang digantikannya. Belukar dan rumput dilihat tepat dari sisi."""
    x, y, z = t @ kanan, t[:, 1], t @ ke
    k = JAUH / (JAUH - z) if nama[:-1] in ('getah', 'hutan', 'kelapa') else np.ones(len(t))
    return x * k, MATA + (y - MATA) * k, z


def buang_terapung(al, kayu):
    """Ranting halus hilang pada saiz gambar jauh, lalu daun di hujungnya kelihatan terapung. Simpan hanya daun yang bersambung dengan tajuk."""
    from scipy import ndimage
    bulat = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + 0.3
    teras, n = ndimage.label(ndimage.binary_opening(al > 0.4, bulat(4)))
    luas = np.bincount(teras.ravel(), minlength=n + 1); luas[0] = 0
    simpan = ndimage.binary_dilation((luas >= 0.03 * luas.max())[teras], bulat(6)) | (kayu > 0.2)
    kumpulan, n = ndimage.label(simpan & (al > 0.1), np.ones((3, 3))); luas = np.bincount(kumpulan.ravel(), minlength=n + 1); luas[0] = 0
    return np.where((luas >= 0.12 * luas.max())[kumpulan], al, 0)


def ambil_gambar(tugas):
    """Lukis satu jenis dari sekelilingnya, dua kali ganda saiz, kemudian dikecilkan. Lihat pandang()."""
    nama, isi, (lebar, tinggi, arah, *_), had = tugas
    tekstur = {}
    a = np.asarray(Image.open(KELUAR / 'ranting-warna.png')); tekstur['daun'] = (np.dstack([T.linear(a[..., :3] / 255.0), a[..., 3] / 255.0]), False)
    for b, (f, _) in KULIT.items():
        q = gambar(SUMBER / f, 256); tekstur[b] = (np.dstack([q, np.ones(q.shape[:2])]), True)
    W, H, (setengah, atas) = lebar * 2, tinggi * 2, had
    hasil = []
    for i in range(arah):
        p = 2 * np.pi * i / arah if arah > 2 else np.pi / 2 * i
        dalam, warna, normal, kayu = np.full((H, W), -1e9), np.zeros((H, W, 3)), np.zeros((H, W, 3)), np.zeros((H, W))
        kanan, ke = np.array([np.cos(p), 0, -np.sin(p)]), np.array([np.sin(p), 0, np.cos(p)])
        for bahan, s in isi.items():
            t, m, uv, w, f = s; w = np.clip(w, 0, 1)                            # sama seperti COLOR_0 dalam pokok.glb
            x, y, sz = pandang(nama, t, kanan, ke)
            sx, sy = (x / setengah * 0.5 + 0.5) * W, (1 - y / atas) * H
            tek = tekstur.get(bahan)
            for a_, b_, c_ in f:
                X, Y = sx[[a_, b_, c_]], sy[[a_, b_, c_]]
                x0, x1, y0, y1 = max(int(X.min()), 0), min(int(X.max()) + 1, W - 1), max(int(Y.min()), 0), min(int(Y.max()) + 1, H - 1)
                luas = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0])
                if x1 < x0 or y1 < y0 or abs(luas) < 1e-6:
                    continue
                yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1] + 0.5
                l1 = ((xx - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (yy - Y[0])) / luas
                l2 = ((X[1] - X[0]) * (yy - Y[0]) - (xx - X[0]) * (Y[1] - Y[0])) / luas
                l0 = 1 - l1 - l2
                j, k = np.nonzero((l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6))
                if not len(j):
                    continue
                L = np.stack([l0[j, k], l1[j, k], l2[j, k]], -1); z = L @ sz[[a_, b_, c_]]; py, px = j + y0, k + x0
                ada = z > dalam[py, px]
                C = L @ w[[a_, b_, c_], :3]
                if tek is not None:
                    im, ulang = tek; q = L @ uv[[a_, b_, c_]]; n_ = im.shape[0]
                    u, v = q[:, 0] * n_, q[:, 1] * n_
                    u, v = (u.astype(int) % n_, v.astype(int) % n_) if ulang else (np.clip(u.astype(int), 0, n_ - 1), np.clip(v.astype(int), 0, n_ - 1))
                    S_ = im[v, u]; C = C * S_[:, :3]; ada &= S_[:, 3] > 0.5
                py, px = py[ada], px[ada]
                dalam[py, px] = z[ada]; warna[py, px] = C[ada]; normal[py, px] = (L @ m[[a_, b_, c_]])[ada]; kayu[py, px] = bahan != 'daun' or t[[a_, b_, c_], 1].max() < 2.6   # panel torehan dan mangkuk ialah sebahagian daripada batang
        pejal = dalam > -1e8; k = lambda q: q.reshape(tinggi, 2, lebar, 2, *q.shape[2:]).mean((1, 3))
        al = k(pejal.astype(float)); W_, N_ = k(warna * pejal[..., None]) / np.maximum(al, 1e-6)[..., None], k(normal * pejal[..., None])
        if nama[:-1] in ('getah', 'hutan'):
            al = buang_terapung(al, k(kayu))
        # selepas ujian alfa 0.5 pada satu piksel, luas daun mesti sama dengan luas sebenarnya
        lo, hi, tebal = 1.0, 6.0, 1.2 if nama.startswith('paku') else 1.0                 # pelepah paku yang nipis hilang apabila gambar dikecilkan
        for _ in range(20):
            g = (lo + hi) / 2
            lo, hi = (g, hi) if (al * g > 0.5).mean() < al.mean() * tebal else (lo, g)
        al = np.clip(al * g, 0, 1)
        from scipy import ndimage
        d = ndimage.distance_transform_edt(al < 0.35, return_distances=False, return_indices=True)
        W_, N_ = W_[tuple(d)], N_[tuple(d)]; N_ /= np.maximum(np.linalg.norm(N_, axis=-1, keepdims=True), 1e-6)
        hasil.append((W_, N_, al, float(pejal.mean())))
    print(' ', nama, 'gambar', arah, 'liputan', round(np.mean([h[3] for h in hasil]), 3), flush=True)
    return nama, [h[:3] for h in hasil]


def baca_rumput():
    """Rumpun rumput daripada rumput.glb yang belum dimampatkan."""
    b = (KELUAR / 'rumput.glb').read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); isi = b[28 + n:]
    def ambil(i):
        c = j['accessors'][i]; v = j['bufferViews'][c['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[c['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[c['type']]
        a = np.frombuffer(isi, t, c['count'] * k, v.get('byteOffset', 0) + c.get('byteOffset', 0)).reshape(-1, k)
        return a / np.iinfo(a.dtype).max if c.get('normalized') else a
    hasil = {}
    for d in j['nodes']:
        p = j['meshes'][d['mesh']]['primitives'][0]; q = p['attributes']; t = ambil(q['POSITION']).astype(float)
        hasil[d['name']] = {'rumput': (t, ambil(q['NORMAL']).astype(float), np.zeros((len(t), 2)), ambil(q['COLOR_0']).astype(float), ambil(p['indices']).reshape(-1, 3))}
    return hasil


def main():
    pokok = {'getah0': getah(3), 'getah1': getah(8), 'hutan0': hutan(21, 18.5, 5.0, 0.52), 'hutan1': hutan(34, 20.5, 3.9, 0.42), 'kelapa0': kelapa(5), 'paku0': paku(2), 'belukar0': belukar(4)}
    semua, isi, segi = Bina(0), {}, {}
    for nama, k in pokok.items():
        isi[nama] = {b: tuple(np.concatenate(s[q]) for q in ('titik', 'normal', 'uv', 'warna', 'muka')) for b, s in k.isi.items()}
        segi[nama] = sum(len(s[4]) for s in isi[nama].values())
        for b, s in k.isi.items():
            semua.isi[f'{nama}_{b}'] = s
    semua.tulis(KELUAR / 'pokok.glb', 'pokok')
    print(segi)
    isi.update(baca_rumput())
    petak, tugas = {}, []
    for nama, (l, t, arah, lajur, x, y) in SUSUN.items():
        P = np.concatenate([s[0] for s in isi[nama].values()])
        # setengah lebar dan tinggi yang memuatkan semua bucu dari mana-mana arah, dengan nisbah petak yang sama
        Q = [pandang(nama, P, np.array([np.cos(p), 0, -np.sin(p)]), np.array([np.sin(p), 0, np.cos(p)])) for p in np.linspace(0, 2 * np.pi, 33)[:-1]]
        jejari, atas = max(np.abs(q[0]).max() for q in Q) * 1.01, max(q[1].max() for q in Q) * 1.01
        skala = max(jejari * 2 / l, atas / t); had = (skala * l / 2, skala * t)
        petak[nama] = {'petak': [x / LEBAR, y / TINGGI, l / LEBAR, t / TINGGI], 'arah': arah, 'lajur': lajur, 'lebar': round(had[0] * 2, 4), 'tinggi': round(had[1], 4)}
        tugas.append((nama, isi[nama], SUSUN[nama], had))
    def pinggang(gambar_):
        """Bahagian bawah gambar hanya batang, jadi segi empatnya ditiruskan: tinggi dan lebar yang paling jimat tetapi memuatkan semua daun."""
        a = np.max([g > 0.1 for *_, g in gambar_], axis=0); t, l = a.shape
        jauh = np.array([np.abs(np.nonzero(q)[0] + 0.5 - l / 2).max() / (l / 2) if q.any() else 0 for q in a])[::-1]    # dari bawah ke atas
        y, baik = (np.arange(t) + 0.5) / t, (2.0, 0.01, 1.0)
        for m in np.linspace(0.05, 0.7, 27):
            b = y < m; w = max(0.0, ((jauh[b] - y[b] / m) / (1 - y[b] / m)).max()) + 0.02
            if w <= 1 and 1 - m * (1 - w) / 2 < baik[0]:
                baik = (1 - m * (1 - w) / 2, m, w)
        return [round(float(baik[1]), 4), round(float(min(baik[2], 1)), 4)]
    W, N, A = np.zeros((TINGGI, LEBAR, 3)), np.zeros((TINGGI, LEBAR, 3)), np.zeros((TINGGI, LEBAR)); N[..., 1] = 1
    with ProcessPoolExecutor(4) as kolam:
        for nama, senarai in kolam.map(ambil_gambar, sorted(tugas, key=lambda q: -sum(len(s[4]) for s in q[1].values()) * q[2][2])):
            l, t, arah, lajur, x, y = SUSUN[nama]; petak[nama]['pinggang'] = pinggang(senarai)
            for i, (w, n, a) in enumerate(senarai):
                s = (slice(y + i // lajur * t, y + (i // lajur + 1) * t), slice(x + i % lajur * l, x + (i % lajur + 1) * l))
                a = a.copy(); a[0] = a[:, 0] = a[:, -1] = 0                         # tepi kosong supaya petak tidak bertindih
                W[s], N[s], A[s] = w, n, a
    srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
    Image.fromarray((np.clip(np.dstack([srgb(np.clip(W, 0, 1)), A]), 0, 1) * 255 + 0.5).astype('u1')).save(KELUAR / 'jauh-warna.png')
    n = N.reshape(TINGGI // 2, 2, LEBAR // 2, 2, 3).mean((1, 3)); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
    Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).astype('u1')).save(KELUAR / 'jauh-normal.png')
    (badan.AKAR / 'percubaan/js/petak-pokok.json').write_text(json.dumps(petak, indent=1) + '\n')


if __name__ == '__main__':
    main()
