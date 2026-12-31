"""Balai polis Bukit Kepong: rumah papan di atas tiang batu, menghadap sungai, dengan anjung dan tangga di hujung barat.

Rupanya mengikut docs/rujukan/bukit-kepong.md: papan krim berbingkai coklat, tiang empat segi yang tebal dan pucat, bumbung lima (limas) zink,
tingkap berdaun, dan papan tanda gelap BUKIT KEPONG / POLICE STATION. Tiada bendera, tiada "Royal".
Jalankan: python alat/model/balai.py
"""
import io

import bpy  # noqa: F401
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import badan
from tukang import ATAS, BATU, COKLAT, KRIM, MENTAH, Bina, satuan

W, D, LANTAI, DINDING = 14.0, 8.0, 1.10, 2.70          # meter; lantai dan ukuran sama seperti SUSUN.bina.balai
X, Y, Z = np.eye(3)
TEDUH, CURAM = 0.70, np.radians(27)                    # cucur melepasi dinding, dan kecuraman bumbung
ANJUNG_Z = -0.15                                       # pusat anjung, sama dengan kotaknya (z -22.4 hingga -19.9)
SISI = [((-W / 2, D / 2), X, W), ((W / 2, D / 2), -Z, D), ((W / 2, -D / 2), -X, W), ((-W / 2, -D / 2), Z, D)]   # selatan, timur, utara, barat: bucu kiri dari luar


# ---------- huruf papan tanda, dilukis sendiri sebagai garisan ----------
# setiap huruf dalam petak 0..1 x 0..1 (y ke bawah): senarai garisan, lengkung sebagai titik
def _lengkung(cx, cy, rx, ry, a0, a1, n=14):
    a = np.radians(np.linspace(a0, a1, n))
    return [(cx + rx * np.cos(t), cy + ry * np.sin(t)) for t in a]


HURUF = {
    'B': [[(0, 0), (0, 1)], [(0, 0), (0.55, 0), *_lengkung(0.55, 0.24, 0.35, 0.24, -90, 90), (0, 0.48)], [(0, 0.48), (0.58, 0.48), *_lengkung(0.58, 0.74, 0.40, 0.26, -90, 90), (0, 1)]],
    'U': [[(0, 0), (0, 0.65), *_lengkung(0.5, 0.65, 0.5, 0.35, 180, 0), (1, 0)]],
    'K': [[(0, 0), (0, 1)], [(0.95, 0), (0, 0.62)], [(0.33, 0.41), (1, 1)]],
    'I': [[(0, 0), (0, 1)]],
    'T': [[(0, 0), (1, 0)], [(0.5, 0), (0.5, 1)]],
    'E': [[(0.9, 0), (0, 0), (0, 1), (0.9, 1)], [(0, 0.48), (0.75, 0.48)]],
    'P': [[(0, 1), (0, 0), (0.55, 0), *_lengkung(0.55, 0.27, 0.40, 0.27, -90, 90), (0, 0.54)]],
    'O': [_lengkung(0.5, 0.5, 0.52, 0.5, 0, 360, 40)],
    'N': [[(0, 1), (0, 0), (1, 1), (1, 0)]],
    'G': [[*_lengkung(0.5, 0.5, 0.52, 0.5, -42, -320, 34), (1.0, 0.56), (0.6, 0.56)]],
    'L': [[(0, 0), (0, 1), (0.85, 1)]],
    'C': [_lengkung(0.5, 0.5, 0.52, 0.5, -42, -318, 32)],
    'S': [[*_lengkung(0.48, 0.26, 0.44, 0.26, -30, -270, 20), *_lengkung(0.48, 0.75, 0.48, 0.25, -90, 150, 20)]],
    'A': [[(0, 1), (0.5, 0), (1, 1)], [(0.17, 0.68), (0.83, 0.68)]],
}


def papan_tanda(w=1024, h=256, k=3):
    """Papan gelap dengan huruf besar pucat dalam dua baris. Cat lama: tidak sekata dan pudar di tepi."""
    r = np.random.default_rng(8)
    topeng = Image.new('L', (w * k, h * k))
    d = ImageDraw.Draw(topeng)
    for teks, y in (('BUKIT KEPONG', 0.13), ('POLICE STATION', 0.56)):
        t, l, g = 0.30 * h * k, 0.205 * h * k, 0.047 * h * k      # tinggi, lebar, tebal garisan
        lebar = [0.0 if c == 'I' else l for c in teks if c != ' ']
        ruang = 0.105 * h * k
        panjang = sum(lebar) + ruang * (len(teks) - 1) + l * 0.55 * teks.count(' ')
        x = (w * k - panjang) / 2
        for c in teks:
            if c == ' ':
                x += l * 0.55 + ruang
                continue
            lh = 0.0 if c == 'I' else l
            for garis in HURUF[c]:
                q = [(x + a * lh, (y * h * k) + b * t) for a, b in garis]
                d.line(q, fill=255, width=int(g), joint='curve')
                for a, b in q:
                    d.ellipse([a - g / 2, b - g / 2, a + g / 2, b + g / 2], fill=255)
            x += lh + ruang
    a = np.asarray(topeng.filter(ImageFilter.GaussianBlur(k * 0.6)).resize((w, h), Image.LANCZOS)).astype(float) / 255
    kabur = lambda s, q: np.asarray(Image.fromarray((r.uniform(size=(h, w)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s))).astype(float) * q
    urat = np.asarray(Image.fromarray((r.uniform(size=(h, 48)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float) / 255 - 0.5
    lusuh = np.clip(kabur(6, 1 / 255) - 0.5, -1, 1) * 5
    gelap = np.array([44, 34, 27.0]) * (1 + 0.35 * urat + 0.25 * lusuh)[..., None]
    pucat = np.array([226, 214, 182.0]) * (1 + 0.10 * urat + 0.12 * lusuh)[..., None]
    f = Image.fromarray(np.clip(gelap * (1 - a[..., None]) + pucat * a[..., None], 0, 255).astype(np.uint8))
    s = io.BytesIO()
    f.save(s, 'PNG')
    return s.getvalue()


def asas(b):
    """Tiang batu, rasuk, gelegar dan lantai."""
    for x in np.linspace(-W / 2 + 0.2, W / 2 - 0.2, 6):
        for z in (-D / 2 + 0.2, 0, D / 2 - 0.2):
            b.tiang_batu(x, z, 0.80)
    for z in (-D / 2 + 0.2, 0, D / 2 - 0.2):
        b.kayu((-W / 2, 0.89, z), (W / 2, 0.89, z), 0.15, 0.18, Z, COKLAT)
    for x in np.arange(-W / 2 + 0.35, W / 2, 0.62):
        b.kayu((x, 1.02, -D / 2 + 0.02), (x, 1.02, D / 2 - 0.02), 0.07, 0.09, X, MENTAH, ruas=2, hujung=False)
    b.petak('papan', (-W / 2, 1.06, -D / 2), X, Z, np.linspace(0, W, 15), np.linspace(0, D, 9), lambda u, v: np.stack([u / 1.57, v / 1.57], -1), MENTAH * [0.7, 0.7, 0.7, 1])
    for (x, z), U, l in SISI:                                     # papan tepi lantai
        N = np.cross(U, ATAS)
        o = np.array([x, 0.985, z]) + N * 0.02
        b.kayu(o - U * 0.035, o + U * (l + 0.035), 0.25, 0.04, ATAS, COKLAT)


def dinding(b):
    lebar_t, bawah, atas = 1.0, 0.85, 2.05
    r = np.random.default_rng(5)
    for n, ((x, z), U, l) in enumerate(SISI):
        asal, N = np.array([x, LANTAI, z]), np.cross(U, ATAS)
        pusat = {W: [1.6, 4.3, 7.0, 9.7, 12.4], D: [1.9, 6.1]}[l]
        if n == 3:
            pusat = [1.35, 6.35]                                  # hujung barat: pintu dan anjung di tengah
        bukaan = [(c - lebar_t / 2, c + lebar_t / 2, bawah, atas) for c in pusat]
        pintu = [(ANJUNG_Z + D / 2 - 0.6, ANJUNG_Z + D / 2 + 0.6, 0.0, 2.1)] if n == 3 else []
        b.dinding(asal, U, l, DINDING, KRIM, bukaan + pintu)
        # rangka: tiang sudut, alang atas dan bawah, dan kayu tegak di sisi setiap tingkap
        for u in (0.0, l):
            b.kayu(asal + U * u + N * 0.0, asal + U * u + ATAS * DINDING, 0.17, 0.17, U, COKLAT)
        for h, t in ((0.07, 0.14), (DINDING - 0.09, 0.18)):
            for u0, u1 in ([(0, l)] if h > 1 or not pintu else [(0, pintu[0][0]), (pintu[0][1], l)]):
                b.kayu(asal + U * u0 + ATAS * h + N * 0.015, asal + U * u1 + ATAS * h + N * 0.015, t, 0.05, ATAS, COKLAT)
        for c0, c1 in zip([0, *pusat], [*pusat, l]):
            t = (c0 + c1) / 2
            if 0 < c0 and c1 < l and not (pintu and pintu[0][0] - 0.2 < t < pintu[0][1] + 0.2):
                b.kayu(asal + U * t + N * 0.012, asal + U * t + ATAS * DINDING + N * 0.012, 0.11, 0.045, U, COKLAT)
        for u0, u1, v0, v1 in bukaan:
            pilih = r.uniform()
            buka = (0, 0) if pilih < 0.22 else tuple(r.uniform(28, 60, 2)) if pilih < 0.45 else tuple(r.uniform(118, 165, 2))
            b.tingkap(asal, U, u0, u1, v0, v1, COKLAT, buka, jeriji=4)
        for u0, u1, v0, v1 in pintu:
            K = lambda u, v, n: asal + U * u + ATAS * v + N * n
            for u in (u0 - 0.05, u1 + 0.05):
                b.kayu(K(u, 0, -0.01), K(u, v1 + 0.02, -0.01), 0.10, 0.15, U, COKLAT)
            b.kayu(K(u0 - 0.13, v1 + 0.06, -0.01), K(u1 + 0.13, v1 + 0.06, -0.01), 0.11, 0.16, ATAS, COKLAT)
            b.daun(K(u0, 0.02, -0.03), U * np.cos(-0.12) + N * np.sin(-0.12), 0.59, v1 - 0.04, COKLAT)
            b.daun(K(u1, 0.02, -0.03), -U * np.cos(-1.25) + N * np.sin(-1.25), 0.59, v1 - 0.04, COKLAT)
    b.bilik(-W / 2 + 0.06, W / 2 - 0.06, LANTAI + 0.01, LANTAI + DINDING - 0.04, -D / 2 + 0.06, D / 2 - 0.06,
            [(-3.4, LANTAI + 2.0, 0.5), (3.9, LANTAI + 2.0, -0.4)], sekat=[(0.6, 1.3, 2.4)],
            perabot=[(-4.2, -2.7, LANTAI, LANTAI + 0.76, -2.2, -1.4, 0.8), (-3.7, -3.25, LANTAI, LANTAI + 0.95, -1.1, -0.75, 0.6), (-0.2, 0.55, LANTAI, LANTAI + 1.85, -3.4, -2.2, 0.6),
                     (5.9, 6.9, LANTAI, LANTAI + 1.7, 1.2, 2.6, 0.6), (2.2, 4.1, LANTAI, LANTAI + 0.5, 2.7, 3.5, 0.6)])


def bumbung(b):
    y0 = LANTAI + DINDING - TEDUH * np.tan(CURAM)                 # tinggi cucur
    x1, z1 = W / 2 + TEDUH, D / 2 + TEDUH
    c, s = np.cos(CURAM), np.sin(CURAM)
    lereng = []
    for n, ((sx, sz), U, l) in enumerate([((-x1, z1), X, 2 * x1), ((x1, z1), -Z, 2 * z1), ((x1, -z1), -X, 2 * x1), ((-x1, -z1), Z, 2 * z1)]):
        luar = np.cross(U, ATAS)
        naik = -luar * c + ATAS * s
        had = lambda u, l=l: (0.0, max(0.0, min(u, l - u, z1) / c))
        b.lereng((sx, y0, sz), U, naik, l, z1 / c, had, karat=0.16)
        lereng.append(np.cross(U, naik))
        # kasau yang menjulur di bawah cucur, dan papan cucur
        for u in np.arange(0.95, l - 0.5, 0.72):
            p = np.array([sx, y0, sz]) + U * u - ATAS * 0.075
            b.kayu(p + naik * 0.05, p + naik * (TEDUH / c + 0.1), 0.05, 0.09, U, COKLAT, ruas=2)
        o = np.array([sx, y0 - 0.055, sz]) + luar * -0.03
        b.kayu(o, o + U * l, 0.15, 0.03, ATAS, COKLAT)
    puncak = y0 + z1 * np.tan(CURAM)
    kiri, kanan = np.array([-x1 + z1, puncak, 0]), np.array([x1 - z1, puncak, 0])
    b.rabung(kiri, kanan, lereng[0], lereng[2])
    for p, q, i, j in (((-x1, y0, z1), kiri, 0, 3), ((x1, y0, z1), kanan, 0, 1), ((x1, y0, -z1), kanan, 2, 1), ((-x1, y0, -z1), kiri, 2, 3)):
        b.rabung(p, q, lereng[i], lereng[j])
    return y0


def anjung(b):
    zc, x0, x1, l = ANJUNG_Z, -8.95, -W / 2, 1.25
    # pelantar
    b.papan((x0, LANTAI, zc + l), X, -Z, x1 - x0, 2 * l, 0.05, MENTAH)
    for z in (zc - l + 0.08, zc, zc + l - 0.08):
        b.kayu((x0 + 0.03, LANTAI - 0.13, z), (x1, LANTAI - 0.13, z), 0.09, 0.16, Z, COKLAT)
    b.kayu((x0, LANTAI - 0.11, zc - l), (x0, LANTAI - 0.11, zc + l), 0.2, 0.04, ATAS, COKLAT)
    for z in (zc - l + 0.1, zc + l - 0.1):
        b._prisma(x0 + 0.1, z, -0.05, 0.10, 0.17, 0.02, BATU, atas=True)
        b.kayu((x0 + 0.1, 0.1, z), (x0 + 0.1, 3.30, z), 0.17, 0.17, X, COKLAT)
        for h in (0.45, 0.88):                                    # selusur di sisi anjung
            b.kayu((x0 + 0.18, LANTAI + h, z), (x1, LANTAI + h, z), 0.05, 0.09, Z, COKLAT)
        for x in np.arange(x0 + 0.42, x1 - 0.1, 0.26):
            b.kayu((x, LANTAI, z), (x, LANTAI + 0.84, z), 0.075, 0.025, X, COKLAT, ruas=2, hujung=False)
    # tangga: lima langkah
    for k in range(1, 5):
        y, x = LANTAI - 0.22 * k, x0 - 0.25 * k + 0.125
        b.kayu((x, y - 0.0225, zc - 0.77), (x, y - 0.0225, zc + 0.77), 0.29, 0.045, X, MENTAH)      # satu papan bagi setiap anak tangga
    for z in (zc - 0.75, zc + 0.75):
        b.kayu((x0 + 0.05, LANTAI - 0.13, z), (x0 - 1.05, LANTAI - 0.13 - 0.22 * 4.4, z), 0.045, 0.24, Z, COKLAT)
        b.kayu((x0 - 0.98, 0.0, z * 1.0), (x0 - 0.98, 0.98, z), 0.08, 0.08, X, COKLAT)
        b.kayu((x0 + 0.02, LANTAI + 0.88, z), (x0 - 1.02, 0.95, z), 0.055, 0.085, Z, COKLAT)
        b.kayu((x0 + 0.02, LANTAI, z), (x0 + 0.02, LANTAI + 0.90, z), 0.08, 0.08, X, COKLAT)
    # bumbung pelana kecil yang masuk ke dalam bumbung besar
    ys, puncak, w, hx = 3.30, 4.62, 1.65, -9.42
    a = np.arctan2(puncak - ys, w)
    panjang = np.hypot(puncak - ys, w)
    for U, asal, luar in ((X, (hx, ys, zc + w), Z), (-X, (-5.3, ys, zc - w), -Z)):
        naik = -luar * np.cos(a) + ATAS * np.sin(a)
        x_di = (lambda u: hx + u) if U[0] > 0 else (lambda u: -5.3 - u)
        # di belakang dinding ia bermula di atas siling, supaya tidak kelihatan di dalam bilik
        b.lereng(asal, U, naik, -5.3 - hx, panjang, lambda u, x_di=x_di: ((3.84 - ys) / np.sin(a) if x_di(u) > -7.0 else 0.0, panjang), keping=1.25, karat=0.2)
    b.rabung((hx, puncak, zc), (-5.35, puncak, zc), (0, np.cos(a), np.sin(a)), (0, np.cos(a), -np.sin(a)))
    b.kayu((x0 + 0.1, ys - 0.02, zc - w + 0.12), (x0 + 0.1, ys - 0.02, zc + w - 0.12), 0.14, 0.16, X, COKLAT)
    for z in (zc - l + 0.1, zc + l - 0.1):
        b.kayu((x0 + 0.1, ys - 0.02, z), (x1, ys - 0.02, z), 0.10, 0.14, Z, COKLAT)
    # muka tebeng layar
    lebar = 2 * w - 0.2
    b.petak('papan', (x0 + 0.02, ys, zc - lebar / 2), Z, ATAS, np.linspace(0, lebar, 15), np.linspace(0, puncak - ys, 6), lambda u, v: np.stack([u / 1.57, 0.2 - v / 1.57], -1), KRIM,
            atas=lambda u: max(0.0, (puncak - ys) * (1 - abs(u - lebar / 2) / w) - 0.01))
    b.petak('papan', (x0 + 0.05, ys, zc + lebar / 2), -Z, ATAS, np.linspace(0, lebar, 9), np.linspace(0, puncak - ys, 4), lambda u, v: np.stack([u / 1.57, 0.2 - v / 1.57], -1), MENTAH,
            atas=lambda u: max(0.0, (puncak - ys) * (1 - abs(u - lebar / 2) / w) - 0.01))
    for z in (zc - w - 0.02, zc + w + 0.02):                      # papan pemeleh
        for x in (hx + 0.02, x0 + 0.0):
            b.kayu((x, ys - 0.09, z), (x, puncak - 0.03, zc), 0.035, 0.2 if x == hx + 0.02 else 0.09, X, COKLAT)
    # papan tanda di hadapan tebeng layar
    t, h, y = 2.30, 0.575, 3.30
    b.papan((x0 - 0.10, y - h / 2, zc - t / 2), Z, ATAS, t, h, 0.045, COKLAT * [0.5, 0.5, 0.5, 1])
    b.petak('tanda', (x0 - 0.104, y - h / 2, zc - t / 2), Z, ATAS, (0, t), (0, h), lambda u, v: np.stack([u / t, 1 - v / h], -1), MENTAH)
    for z in (-1, 1):
        b.kayu((x0 - 0.105, y - h / 2 - 0.02, zc + z * (t / 2 + 0.01)), (x0 - 0.105, y + h / 2 + 0.02, zc + z * (t / 2 + 0.01)), 0.045, 0.06, Z, COKLAT)
    for q in (-1, 1):
        b.kayu((x0 - 0.105, y + q * (h / 2 + 0.01), zc - t / 2), (x0 - 0.105, y + q * (h / 2 + 0.01), zc + t / 2), 0.045, 0.06, ATAS, COKLAT)


def kubu_bawah(b):
    """Dinding papan tebal di bawah bahagian sungai, dengan dua lubang tembakan untuk Bren (x 0.3 dan 2.8)."""
    x0, x1, z = -1.25, 4.35, -D / 2 - 0.07                        # di luar tapak dan kepala tiang batu
    lubang = [(x1 - 0.3 - 0.45, x1 - 0.3 + 0.45, 0.22, 0.62), (x1 - 2.8 - 0.45, x1 - 2.8 + 0.45, 0.22, 0.62)]
    f = lambda u, v: np.stack([u / 1.57, 0.1 - v / 1.57], -1)
    us, vs = np.unique(np.r_[np.linspace(0, x1 - x0, 11), [q for l in lubang for q in l[:2]]]), [0, 0.22, 0.42, 0.62, 0.80]
    b.petak('papan', (x1, 0, z - 0.06), -X, ATAS, us, vs, f, MENTAH, lubang)
    b.petak('papan', (x0, 0, z + 0.06), X, ATAS, np.sort(x1 - x0 - us), vs, f, MENTAH, [(x1 - x0 - l[1], x1 - x0 - l[0], *l[2:]) for l in lubang])
    for c in (0.3, 2.8):
        for q in (-0.47, 0.47):
            b.kayu((c + q, 0, z), (c + q, 0.8, z), 0.09, 0.16, X, MENTAH)
        for y in (0.20, 0.64):
            b.kayu((c - 0.5, y, z), (c + 0.5, y, z), 0.05, 0.17, ATAS, MENTAH)


if __name__ == '__main__':
    b = Bina(21)
    asas(b)
    dinding(b)
    bumbung(b)
    anjung(b)
    kubu_bawah(b)
    b.gambar['tanda'] = papan_tanda()
    b.bayang()
    b.tulis(badan.KERJA.parent / 'balai.glb', 'balai')
