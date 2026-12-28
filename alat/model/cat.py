"""Lukis pakaian dan kulit badan semua orang: warna, normal dan ORM.

Semua corak batik, pelekat dan bunga dilukis oleh skrip ini, tidak disalin daripada mana-mana reka bentuk sebenar.
Kain yang warnanya boleh ditukar dalam permainan dilukis neutral, kemudian didarab dengan 'faktor'.
"""
import math

import bpy
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

import busana as S
import butiran as B
import jala
import tekstur as T

TAU = 2 * math.pi
KHAKI = '#a8956a'       # sama seperti konstabel yang sudah diluluskan
KAIN = (B.KAIN, B.KOLAR, B.LAPEL, B.BELAH, B.POKET, B.PENUTUP, B.TALI_BAHU)
dub = lambda x: x[..., None]
lerp = lambda a, b, t: a * (1 - t) + b * t


# ---------- corak ----------
def sel(u, v, jarak, benih, goyang=0.0, selang=True):
    """Titik terdekat pada grid: pulangkan kedudukan tempatan (m) dan nombor rawak setiap sel."""
    baris = np.floor(v / jarak)
    geser = (baris % 2) * 0.5 if selang else 0
    lajur = np.floor(u / jarak - geser)
    h = lambda k: np.modf(np.abs(np.sin(lajur * 127.1 + baris * 311.7 + benih * 17.3 + k * 74.7) * 43758.5453))[0]
    du = u - (lajur + geser + 0.5 + (h(1) - 0.5) * goyang) * jarak
    dv = v - (baris + 0.5 + (h(2) - 0.5) * goyang) * jarak
    return du, dv, h(3)


def had(d, lembut):
    """1 di dalam (d < 0), 0 di luar."""
    return np.clip(0.5 - d / lembut, 0, 1)


def kelopak(du, dv, r, n, putar=0.0, dalam=0.42):
    a = np.arctan2(dv, du) + putar
    return np.hypot(du, dv) - r * (1 - dalam + dalam * np.abs(np.cos(a * n / 2)))


def daun(du, dv, a, jauh, panjang, lebar):
    """Sehelai daun pada arah a, bermula pada jarak `jauh` dari pusat."""
    x, y = du * math.cos(a) + dv * math.sin(a) - jauh, -du * math.sin(a) + dv * math.cos(a)
    t = np.clip(x / panjang, 0, 1)
    return np.maximum(np.abs(y) - lebar * np.sin(math.pi * t ** 0.8), np.maximum(-x, x - panjang))


def batik(p, m, warna, jarak, benih, n=8, kepala=None):
    """Kain batik: bunga besar, sulur daun, bunga kecil dan isen titik di atas warna latar, dengan retak lilin yang halus.
    kepala: u di mana kepala kain (deretan pucuk rebung) bermula."""
    latar, krim, isi, gelap = (T.heks(w) for w in warna)
    u, v = p['asal'][..., 0], p['asal'][..., 1]
    w = np.broadcast_to(latar, u.shape + (3,)).copy()
    e = 0.0009
    letak = lambda w, k, c: lerp(w, c, dub(k))
    du, dv, _ = sel(u, v, 0.0085, benih + 5)
    w = letak(w, had(np.hypot(du, dv) - 0.0011, e) * 0.55, krim)
    du, dv, r = sel(u, v, jarak, benih)
    jejari = jarak * 0.27
    for i in range(6):
        a = i * TAU / 6 + 0.3
        d = daun(du, dv, a, jejari * 0.95, jarak * 0.24, jarak * 0.048)
        w = letak(w, had(d - 0.0012, e), krim)
        w = letak(w, had(d, e), isi if i % 2 else gelap)
        w = letak(w, had(np.abs(-du * math.sin(a) + dv * math.cos(a)) - 0.0004, e) * had(d + 0.001, e), krim)
    d = kelopak(du, dv, jejari, n, r * 0.4)
    w = letak(w, had(d - 0.0014, e), krim)
    w = letak(w, had(d, e), isi)
    w = letak(w, had(kelopak(du, dv, jejari * 0.66, n, r * 0.4 + math.pi / n), e), krim * 0.92)
    w = letak(w, had(kelopak(du, dv, jejari * 0.56, n, r * 0.4 + math.pi / n), e), latar)
    w = letak(w, had(np.hypot(du, dv) - jejari * 0.20, e), krim)
    w = letak(w, had(np.hypot(du, dv) - jejari * 0.11, e), gelap)
    du, dv, r = sel(u + jarak * 0.5, v, jarak, benih)       # bunga kecil di celah bunga besar
    d = kelopak(du, dv, jarak * 0.085, 5, r * 6)
    w = letak(w, had(d - 0.0010, e), krim)
    w = letak(w, had(d, e), gelap)
    w = letak(w, had(np.hypot(du, dv) - jarak * 0.022, e), krim)
    if kepala is not None:
        lebar = 0.27
        s = u - kepala
        di = m & (s > 0) & (s < lebar)
        q = np.broadcast_to(gelap, w.shape).copy()
        gigi = np.abs(np.mod(v / 0.062, 1) - 0.5) * 2
        for tepi in (s, lebar - s):
            d = (tepi - 0.020 - (1 - gigi) * lebar * 0.36) * 0.4
            q = letak(q, had(d, e), krim)
            q = letak(q, had(d + 0.0016, e), isi)
            q = letak(q, had(d + 0.0062, e), latar)
            du, dv, _ = sel(tepi, v, 0.0085, 1, selang=False)
            q = letak(q, had(np.hypot(du, dv) - 0.0012, e) * (d < -0.004), krim)
            q = letak(q, had(np.abs(tepi - 0.014) - 0.0045, e), krim)
            q = letak(q, had(np.abs(tepi - 0.014) - 0.0025, e), latar)
        du, dv, _ = sel(s - lebar / 2 + 0.031, v, 0.062, 3, selang=False)
        q = letak(q, had(kelopak(du, dv, 0.012, 6), e) * (np.abs(s - lebar / 2) < 0.02), krim)
        w[di] = q[di]
    retak = np.abs(T.bising(u.shape[0], 0.035, benih + 9, 3)(p['kedudukan']))
    w = lerp(w, krim, dub(np.exp(-(retak / 0.012) ** 2) * 0.22))
    return w


def pelekat(p, warna, jarak):
    """Kain petak: jalur loseng dan pakan yang bersilang. warna: latar, lalu (warna, tengah, lebar) sebagai pecahan jarak."""
    latar, jalur = T.heks(warna[0]), warna[1:]
    arah = []
    for k in (0, 1):
        s = np.mod(p['asal'][..., k] / jarak, 1)
        w = np.broadcast_to(latar, s.shape + (3,)).copy()
        for c, t, l in jalur:
            w = lerp(w, T.heks(c), dub(had((np.abs(np.mod(s - t + 0.5, 1) - 0.5) - l / 2) * jarak, 0.0009)))
        arah.append(w)
    return (arah[0] + arah[1]) / 2


def bunga_kecil(p, warna, jarak, benih):
    """Kain kapas berbunga kecil: tangkai bunga bertabur, setiap satu menghala ke arah sendiri."""
    latar, satu, dua, hijau = (T.heks(w) for w in warna)
    u, v = p['asal'][..., 0], p['asal'][..., 1]
    w = np.broadcast_to(latar, u.shape + (3,)).copy()
    e = 0.0008
    lapis = lambda w, d, c, k=1.0: lerp(w, c, dub(had(d, e) * k))
    for i, (geser, saiz) in enumerate(((0.0, 1.0), (0.5, 0.62))):       # bunga besar, kemudian bunga kecil di celahnya
        du, dv, r = sel(u + geser * jarak, v + geser * jarak * 0.9, jarak, benih + i, 0.45)
        a = r * TAU
        x, y = du * np.cos(a) + dv * np.sin(a), -du * np.sin(a) + dv * np.cos(a)
        w = lapis(w, np.maximum(np.abs(y + 40 * x * x) - 0.0005, np.maximum(-x, x - 0.0125 * saiz)), hijau)        # tangkai
        for sudut, jauh in ((0.55, 0.0052), (-0.60, 0.0078)):
            w = lapis(w, daun(x - jauh * saiz, y, sudut, 0.0006, 0.0070 * saiz, 0.0019 * saiz), hijau)
        c = np.where(dub(np.mod(r * 7.3, 1) > 0.45), satu, dua) if i == 0 else dua
        d = kelopak(x, y, 0.0072 * saiz, 5, r * 9)
        w = lapis(w, d - 0.0007, latar * 0.62)
        w = lapis(w, d, c)
        w = lapis(w, np.hypot(x, y) - 0.0019 * saiz, T.heks('#d9b45a'))
    return w


BATIK_A = ('#5a2422', '#cdb58c', '#8a4a2c', '#262b3f')
BATIK_B = ('#26304a', '#cfc0a0', '#7b3a2c', '#3f5a57')
PELEKAT = ('#39513f', ('#b9b396', 0.10, 0.05), ('#b9b396', 0.20, 0.02), ('#6b2c2a', 0.50, 0.16), ('#23303f', 0.78, 0.10), ('#b9b396', 0.50, 0.015))
KAIN_KEPALA = ('#6a3a2f', ('#c8bb9b', 0.25, 0.16), ('#2b2e3a', 0.70, 0.22))

# gaya setiap bahagian. kuat: kekasaran tenunan. saiz: meter setiap ulangan tenunan. faktor: warna yang boleh ditukar.
DRIL, KAPAS = dict(kuat=0.45, saiz=0.60, kedut=1.0), dict(kuat=0.24, saiz=0.42, kedut=0.75)
GAYA = {
    'polis': {'baju': dict(DRIL, faktor=KHAKI), 'seluar': dict(DRIL, faktor=KHAKI)},
    'tambahan': {'baju': dict(DRIL, faktor=KHAKI), 'seluar_panjang': dict(DRIL, faktor=KHAKI)},
    'penyerang': {'baju': dict(DRIL, faktor='#857f5c', lusuh=1.0), 'seluar': dict(DRIL, faktor='#857a58', lusuh=1.0, tampal=True), 'topi_bintang': dict(DRIL, warna='#77734f', lusuh=0.8),
                  'baju_kampung': dict(KAPAS, faktor='#5b6470', lusuh=0.7), 'seluar_kampung': dict(KAPAS, faktor='#4d473e', lusuh=0.8), 'ikat_kepala': dict(KAPAS, corak=lambda p, m: pelekat(p, KAIN_KEPALA, 0.030))},
    'wanita': {'baju_kurung': dict(KAPAS, faktor='#8b9a90'), 'kebaya': dict(KAPAS, faktor='#cbbfa6'), 'selendang': dict(KAPAS, faktor='#b59a86', nipis=True),
               'sarung': dict(KAPAS, corak=lambda p, m: batik(p, m, BATIK_A, 0.135, 3, 8, kepala=float(np.ceil(p['asal'][..., 0][m].max() * 100) / 100) - 0.29)),
               'sarung_b': dict(KAPAS, corak=lambda p, m: batik(p, m, BATIK_B, 0.110, 7, 10))},
    'budak_l': {'baju': dict(KAPAS, faktor='#cfc8b4'), 'seluar_pendek': dict(DRIL, faktor='#6f6047')},
    'budak_p': {'gaun': dict(KAPAS, corak=lambda p, m: bunga_kecil(p, ('#cdb3a4', '#8c3b3f', '#f1e8d6', '#5d6b4a'), 0.040, 5))},
    'kampung': {'baju_melayu': dict(KAPAS, faktor='#93a0a4'), 'seluar': dict(KAPAS, faktor='#5c5346'), 'sarung': dict(KAPAS, corak=lambda p, m: pelekat(p, PELEKAT, 0.085))},
}
# setiap gambar: (nama, saiz, bahagian). berat: piksel setiap meter berbanding bahagian lain.
GAMBAR = {
    'polis': [('baju', 2048, ['baju', 'pangkat_3', 'pangkat_2']), ('lain', 2048, ['seluar', 'songkok', 'lencana', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but'])],
    'tambahan': [('baju', 1536, ['baju', 'seluar_panjang', 'beret', 'tali_pinggang', 'but'])],
    'penyerang': [('seragam', 2048, ['baju', 'seluar', 'topi_bintang', 'pembalut', 'kasut_kanvas', 'beg', 'tali_dada']), ('kampung', 1536, ['baju_kampung', 'seluar_kampung', 'ikat_kepala'])],
    'wanita': [('baju', 2048, ['baju_kurung', 'sarung', 'selendang', 'kebaya', 'sarung_b'])],
    'budak_l': [('baju', 1024, ['baju', 'seluar_pendek'])],
    'budak_p': [('baju', 1024, ['gaun'])],
    'kampung': [('baju', 1536, ['baju_melayu', 'sarung', 'seluar', 'songkok'])],
}
BERAT = {'songkok': 1.0, 'lencana': 2.2, 'tali_pinggang': 1.4, 'kantung_peluru': 1.3, 'stoking': 0.8, 'pembalut': 0.9, 'but': 1.2, 'kasut_kanvas': 1.2, 'beret': 1.1, 'topi_bintang': 1.5, 'beg': 0.9, 'tali_dada': 1.2,
         'ikat_kepala': 1.5, 'pangkat_3': 1.2, 'pangkat_2': 1.2, 'selendang': 0.7, 'sarung': 1.0, 'sarung_b': 1.0}
SAIZ_KULIT = {'polis': 1024, 'tambahan': 1024, 'penyerang': 1024, 'wanita': 1024, 'budak_l': 768, 'budak_p': 768, 'kampung': 1024}
# bahagian yang dipakai serentak semasa membakar bayang sentuhan
SET = {'polis': [['baju', 'pangkat_3', 'seluar', 'songkok', 'lencana', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but'], ['pangkat_2', 'baju']],
       'tambahan': [['baju', 'seluar_panjang', 'beret', 'tali_pinggang', 'but']],
       'penyerang': [['baju', 'seluar', 'topi_bintang', 'pembalut', 'kasut_kanvas'], ['baju', 'seluar', 'beg', 'tali_dada'], ['baju_kampung', 'seluar_kampung', 'ikat_kepala', 'kasut_kanvas']],
       'wanita': [['baju_kurung', 'sarung'], ['kebaya', 'sarung_b'], ['selendang', 'baju_kurung', 'sarung']],
       'budak_l': [['baju', 'seluar_pendek']], 'budak_p': [['gaun']], 'kampung': [['baju_melayu', 'sarung', 'songkok'], ['baju_melayu', 'seluar']]}


# ---------- kain ----------
def titik_kelim(o):
    """Titik di sepanjang semua kelim: tepi antara lipatan dalam dan kain luar."""
    b = jala.baca(o)
    lp = b.faces.layers.int.get('panel')
    t = []
    for e in b.edges:
        f = [x[lp] for x in e.link_faces]
        if len(f) == 2 and (f[0] == B.KELIM) != (f[1] == B.KELIM) or len(f) == 1 and f[0] == B.KAIN:
            a, c = e.verts[0].co, e.verts[1].co
            t += [tuple(a.lerp(c, i / 6)) for i in range(6)]
    b.free()
    return np.array(t) if t else np.array([(0, 0, 9.0)])


def kain(p, m, o, g, px, uk, benih, rata):
    """Satu pakaian: tenunan, jahitan kelim, kedut di sendi, warna pudar dan (jika lusuh) kotoran serta tampalan."""
    n = p['isi'].shape[0]
    pos, panel, k = p['kedudukan'], p['panel'], uk.k
    x, y, z = np.moveaxis(pos, -1, 0)
    ax = np.abs(x)
    utama = m & (panel == B.KAIN)
    # jarak dari tepi pulau UV hanya bermakna pada tampalan (kolar, poket); pada kain utama, jarak diukur dari kelim sebenar
    mm = ndimage.distance_transform_edt(m & ~utama) / px * 1000
    kelim = np.full((n, n), 999.0, np.float32)
    kelim[utama] = cKDTree(titik_kelim(o)).query(pos[utama], distance_upper_bound=0.08)[0].clip(0, 0.08) * 1000
    b1, b2 = T.bising(n, 0.16, benih)(pos), T.bising(n, 0.012, benih + 1, 3)(pos)
    jahit, tepi = np.zeros((n, n), np.float32), np.zeros((n, n), np.float32)
    for j, jarak in T.JAHIT.items():
        s = m & (panel == j)
        jahit[s] = T._jahitan(p, kelim if j == B.KAIN else mm, 17.0 if j == B.KAIN else jarak)[s]
        tepi[s] = np.exp(-((kelim if j == B.KAIN else mm)[s] / (1.4 if j == B.KAIN else 1.6)) ** 2)
    lengan = utama & (z > uk.bahu.z - 0.13 * k)
    garis = np.abs(ax - uk.bahu.x * 1.05) * 1000        # jahitan lubang lengan
    jahit = np.maximum(jahit, np.where(lengan, T._jahitan(p, garis, 3.2), 0))
    alur = np.where(lengan, np.exp(-((garis - 1.0) / 0.9) ** 2), 0) + np.where(utama, np.exp(-((kelim - 18.6) / 1.0) ** 2), 0)
    # kedut: rabung tajam, paling banyak di siku, ketiak, pinggang, celah kaki, lutut dan hujung kain
    def dekat(t, r):
        t = np.array(t)
        d = np.minimum(np.linalg.norm(pos - t, axis=-1), np.linalg.norm(pos - t * (-1, 1, 1), axis=-1))
        return np.exp(-(d / (r * k)) ** 2)
    banyak = 0.35 + 0.9 * dekat(uk.siku, 0.09) + 0.8 * dekat((uk.bahu.x * 1.04, uk.bahu.y, uk.bahu.z - 0.10 * k), 0.07) + 0.8 * dekat((0.02, uk.pinggul.y - 0.05, uk.pinggul.z), 0.10) + 0.8 * dekat(uk.lutut, 0.11) + 0.5 * np.exp(-((z - uk.pinggang) / (0.05 * k)) ** 2)
    banyak += 0.5 * np.exp(-(np.abs(z - uk.kaki.z - 0.05) / (0.07 * k)) ** 2)
    lipat = (1 - np.abs(np.clip(T.bising(n, 0.060 * k, benih + 2, 2)(pos * np.array([1.0, 1.0, 0.60])), -1, 1))) ** 3
    lipat = ndimage.gaussian_filter(lipat * np.minimum(banyak, 1.5) * utama * g['kedut'], 2.0 * n / 2048)
    kedut = np.exp(-(np.where(utama, kelim, mm) / 10) ** 2) * b2
    skala = px / 1700
    xy = T.normal_drpd_tinggi(ndimage.gaussian_filter((0.9 * jahit + 0.8 * kedut - 1.1 * alur) * m, 0.6), 0.55 * min(1, 0.35 + skala * 0.65))
    xy += T.normal_drpd_tinggi(lipat, 3.0 * skala)
    xy += T._tile('denim_fabric_03', p, g['saiz'], 'nor_gl') * g['kuat']
    xy += 0.05 * np.stack([b2, np.roll(b2, 9, 0)], -1)
    if rata is not None:
        q = rata * 2 - 1
        q = q[..., :2] / np.maximum(q[..., 2:], 0.25)
        xy[utama] += q[utama] * (1.25 if not g.get('nipis') else 0.9)
    arm = T._tile('denim_fabric_03', p, g['saiz'], 'arm')[..., 0]
    benang = arm - ndimage.gaussian_filter(arm, 6)
    atas = np.clip(p['normal'][..., 2], 0, 1)
    nada = 0.86 + 0.05 * b1 + 0.025 * b2 + 0.40 * g['kuat'] * benang + 0.05 * atas + 0.05 * tepi - 0.08 * jahit - 0.11 * alur + 0.05 * (lipat - 0.3)
    warna = np.repeat(dub(nada), 3, -1)
    if 'corak' in g:
        warna = g['corak'](p, m) * dub(nada / 0.86)
    elif 'warna' in g:
        warna = T.heks(g['warna']) * dub(nada / 0.86)
    kasar = 0.88 + 0.05 * b1
    if g.get('lusuh'):      # pakaian orang di hutan: pudar tidak sekata, berpeluh dan berdebu di bawah
        besar = T.bising(n, 0.10, benih + 7, 3)(pos)
        warna = warna * dub(1 + g['lusuh'] * (0.13 * np.clip(besar, -1, 1) + 0.10 * atas - 0.02))
        debu = np.clip((uk.lutut.z * 0.95 - z) / (0.30 * k), 0, 1) * np.clip(0.55 + 0.5 * besar, 0, 1) * g['lusuh']
        warna = lerp(warna, (np.array([0.62, 0.47, 0.34]) if 'faktor' in g else T.heks('#7a5a3c')) * dub(nada / 0.86), dub(0.45 * debu))
    if g.get('tampal'):     # satu tampalan jahitan tangan di lutut kiri
        a, c = (x - uk.lutut.x) / 0.047, (z - uk.lutut.z - 0.035) / 0.052
        d = (1 - np.maximum(np.abs(a + 0.06 * c), np.abs(c))) * 47
        s = utama & (d > 0) & (y < uk.lutut.y)
        warna[s] = (warna * np.array([0.80, 0.86, 0.84]) * dub(1 - 0.35 * np.exp(-(d / 1.2) ** 2) + 0.30 * T._jahitan(p, d, 4.0, 0.7, 0.007)))[s]
    s = m & (panel == B.BUTANG)
    warna[s], kasar[s], xy[s] = (0.40 if 'faktor' in g else T.heks('#b8ab90')), 0.45, 0
    s = m & (panel == S.LAPIK)      # sebelah dalam kain: gelap, tanpa butiran
    warna[s] = (np.array([0.10] * 3) if 'faktor' in g else np.median(warna[utama], 0) * 0.12)
    kasar[s], xy[s] = 1.0, 0
    return warna, xy, kasar


def lukis(k, nama, n, objek, uk, skala, rata, ao):
    """Lukis satu gambar yang dikongsi beberapa bahagian. rata: {bahagian: gambar normal yang dibakar}."""
    p = T.lukis(objek, n)
    isi_, pos, a, panel = p['isi'], p['kedudukan'], p['asal'], p['panel']
    warna, xy = np.full((n, n, 3), 0.2, np.float32), np.zeros((n, n, 2), np.float32)
    kasar, logam = np.full((n, n), 0.85, np.float32), np.zeros((n, n), np.float32)
    ialah = {o.name: p['objek'] == i for i, o in enumerate(objek)}
    px = np.ones((n, n), np.float32) * skala * n
    for x, m in ialah.items():
        px[m] *= BERAT.get(x, 1.0)
        if x in GAYA[k]:
            c, q, r = kain(p, m, bpy.data.objects[x], GAYA[k][x], skala * n * BERAT.get(x, 1.0), uk, 11 + 20 * len(x), rata.get(x))
            warna[m], xy[m], kasar[m] = c[m], q[m], r[m]
    mm = ndimage.distance_transform_edt(isi_) / px * 1000
    b1, b2, b3 = T.bising(n, 0.05, 21)(pos), T.bising(n, 0.008, 22, 3)(pos), T.bising(n, 0.0022, 23, 2)(pos)
    kuat = 0.4 + 0.6 * min(1, skala * n / 1700)

    def isi(m, w, r, h=None, t=1.0, met=0.0, tambah=None):
        if not m.any():
            return
        warna[m] = np.broadcast_to(w, (n, n, 3))[m]
        kasar[m] = np.broadcast_to(r, (n, n))[m]
        logam[m] = met
        q = np.zeros((n, n, 2), np.float32)
        if h is not None:
            q += T.normal_drpd_tinggi(h * m, t * kuat)
        if tambah is not None:
            q += tambah
        xy[m] = q[m]
    ada = lambda x: isi_ & (panel == x)
    tidak = np.zeros((n, n), bool)
    tenun = lambda s, q: T._tile('denim_fabric_03', p, s, 'nor_gl') * q
    if ada(B.RAJUT).any():
        rusuk = np.sin(a[..., 0] * TAU / 0.0042) * 0.5 + 0.5
        kait = np.sin(a[..., 1] * TAU / 0.0026 + a[..., 0] * TAU / 0.0021) * 0.5 + 0.5
        isi(ada(B.RAJUT), T.heks('#2a2d33') * dub(0.72 + 0.35 * rusuk + 0.12 * kait + 0.10 * b1 + 0.10 * b3), 0.95, 0.9 * rusuk + 0.4 * kait + 0.3 * b3, 0.55)
    if ada(B.BALUT).any():      # kain balut: jalur pucat bagi polis, khaki kusam yang berlumpur bagi penyerang
        lawan = k == 'penyerang'
        debu = np.clip(((0.30 if lawan else 0.165) - pos[..., 2]) / (0.16 if lawan else 0.05), 0, 1)
        gelung = np.mod(pos[..., 2] / 0.032 + np.arctan2(pos[..., 0] - np.sign(pos[..., 0]) * uk.kaki.x, pos[..., 1] - uk.kaki.y) / TAU * np.sign(pos[..., 0]), 1)
        jalur = np.exp(-(np.minimum(gelung, 1 - gelung) / 0.055) ** 2) * lawan
        asas = T.heks('#7d7352' if lawan else '#a99a75') * dub((0.95 + 0.10 * b1 + 0.07 * b2 + 0.05 * b3) * (1 - 0.38 * jalur))
        if lawan:       # lumpur tanah laterit, tidak sekata
            asas = lerp(asas, T.heks('#66452f') * dub(0.95 + 0.10 * b2), dub(np.clip(debu * (0.62 + 0.25 * b1), 0, 0.80)))
        else:
            asas = asas * (1 - dub(debu) * np.array([0.10, 0.18, 0.25]))
        isi(ada(B.BALUT), asas, 0.95,
            0.5 * b3 + 0.5 * b2 - 3.0 * ndimage.gaussian_filter(jalur, 1.5), 0.5, tambah=tenun(0.7, 0.6))
    s = ada(B.KULIT_LEMBU)
    but = ialah.get('but', tidak)
    if s.any():
        lembu = T._tile('brown_leather', p, 0.33, 'diff') @ T.LUM
        urat = lembu / max(float(lembu[s].mean()), 1e-3)
        lusuh = np.exp(-(mm / 2.2) ** 2)
        gelap = np.where(dub(but | ialah.get('beret', tidak)), T.heks('#2c1c13'), T.heks('#4a2d18'))
        w = gelap * dub(0.55 + 0.45 * urat + 0.13 * b1 + 0.05 * b2) * (1 + dub(lusuh) * 0.55)
        tanah = but * np.clip((0.075 - pos[..., 2]) / 0.05, 0, 1) * np.clip(0.55 + 0.35 * b2 + 0.3 * b1, 0, 1)
        w = w * (1 - dub(tanah) * 0.55) + T.heks('#7a4a2c') * dub(tanah) * 0.55
        jahit = T._jahitan(p, mm, 3.6, 0.5, 0.0042) * ~but
        isi(s, w * (1 + dub(jahit) * 0.7), 0.50 + 0.10 * b1 - 0.08 * lusuh + 0.38 * tanah + 0.10 * (1 - np.clip(urat, 0, 1)), 0.8 * jahit + 0.25 * b2, 0.6, tambah=T._tile('brown_leather', p, 0.33, 'nor_gl') * 0.9)
    isi(ada(B.TALI_BUT), T.heks('#a59a80' if k == 'penyerang' else '#1d1613') * dub(1 + 0.12 * b2), 0.85, 0.5 * b3, 0.6)
    isi(ada(B.TAPAK_BUT), T.heks('#2b211b') * dub(1 + 0.15 * b1 + 0.08 * b3) + T.heks('#7a4a2c') * dub(np.clip(0.28 + 0.10 * b2 + 0.10 * b1, 0, 0.5)), 0.92, 0.4 * b2 + 0.4 * b3, 0.6)
    isi(ada(B.BALDU), T.heks('#17171b') * dub(1.0 + 0.18 * b1 + 0.16 * b3), 0.93, 0.35 * b3, 0.35)
    isi(ada(S.BULU), T.heks('#1c2030') * dub(1.0 + 0.14 * b1 + 0.22 * b3), 0.97, 0.7 * b3 + 0.5 * b2, 0.5)
    if ada(S.KANVAS).any():     # kasut, beg dan kantung kain: hijau zaitun yang pudar di tepi
        kasut = ialah.get('kasut_kanvas', tidak)
        tepi = np.exp(-(mm / 3.0) ** 2)
        w = np.where(dub(kasut), T.heks('#4f5140'), np.where(dub(ialah.get('beg', tidak)), T.heks('#5d5b3e'), T.heks('#726847'))) * dub(0.95 + 0.12 * b1 + 0.08 * b2 + 0.05 * b3 + 0.22 * tepi)
        tanah = kasut * np.clip((0.085 - pos[..., 2]) / 0.05, 0, 1) * np.clip(0.6 + 0.35 * b2 + 0.3 * b1, 0, 1)
        jahit = T._jahitan(p, mm, 4.5, 0.6, 0.0042)
        isi(ada(S.KANVAS), lerp(w, T.heks('#7a4a2c'), dub(tanah * 0.5)) * dub(1 + 0.35 * jahit), 0.93, 0.8 * jahit + 0.5 * b2 + 0.3 * b3, 0.6, tambah=tenun(0.40, 0.75))
    isi(ada(S.GETAH), T.heks('#3a3a34') * dub(1 + 0.12 * b1 + 0.08 * b2) + T.heks('#7a4a2c') * dub(np.clip(0.22 + 0.10 * b2, 0, 0.4)), 0.88, 0.3 * b2, 0.5)
    isi(ada(S.BINTANG), T.heks('#a3201c') * dub(1 + 0.08 * b2 + 0.05 * b3), 0.60, 0.2 * b3, 0.3)
    isi(ada(S.TALI_KAIN), T.heks('#6a6245') * dub(0.95 + 0.10 * b1 + 0.10 * np.sin(a[..., 0] * TAU / 0.0022) + 0.25 * np.exp(-(mm / 1.6) ** 2)), 0.93, 0.5 * b3, 0.5, tambah=tenun(0.35, 0.8))
    isi(ada(S.PANGKAT), T.heks('#d6cdb4') * dub(0.95 + 0.05 * b1 + 0.05 * b3) * dub(1 - 0.35 * np.exp(-(mm / 0.8) ** 2)), 0.90, 0.4 * b3, 0.5, tambah=tenun(0.30, 0.6))
    s, lencana = ada(B.LOGAM), ialah.get('lencana', tidak)
    pucat = lencana | ialah.get('kebaya', tidak)
    isi(s, np.where(dub(pucat), T.heks('#c9c6bd'), T.heks('#8d7644')) * dub(1 + 0.05 * b2 + 0.03 * b3), 0.45 + 0.06 * b2, 0.15 * b3, 0.3, met=0.85)
    f = n // ao.shape[0]
    ao[lencana[::f, ::f]] = 1
    T.siap(f'{k}-{nama}', p, warna, xy, kasar, logam, ao, np.median(warna[isi_], 0))


# ---------- kulit badan ----------
def kulit_badan(k, wajah, kulit, muka, ao):
    """Leher, lengan, tangan dan kaki yang dikongsi semua orang dalam kumpulan. Dilukis pada nada asas; permainan mendarabnya dengan 'nada' setiap orang."""
    n = SAIZ_KULIT[k]
    contoh = T.lukis([muka], 320)
    kepala = contoh['isi'] & (contoh['asas'][..., 2] > 1.40)
    nada = lambda nama: T.nada_kepala(contoh, T.nada_kulit(T.baca_gambar(T.gambar_kulit(nama)), contoh['asal'][..., 0], contoh['asal'][..., 1]), kepala)
    p = T.lukis([kulit], n)
    isi, pos, asas = p['isi'], p['kedudukan'], p['asas']
    sumber = T.baca_gambar(T.gambar_kulit(wajah['kulit']))
    u, v = p['asal'][..., 0], p['asal'][..., 1]
    rujuk = nada('young_asian_male')
    w = T.nada_kulit(sumber, u, v) * (rujuk / nada(wajah['kulit']))
    t = T._garis_leher(asas[..., 2]) * (isi & (asas[..., 2] > 1.20) & (np.abs(asas[..., 0]) < 0.16))
    w = lerp(w, rujuk, dub(t))
    f = n // ao.shape[0]
    ao = lerp(ao, 1.0, dub(t[::f, ::f]))
    b1, b2 = T.bising(n, 0.030, 5)(pos), T.bising(n, 0.004, 6, 3)(pos)
    w *= dub(1 + 0.045 * b1 + 0.030 * b2)
    rata = np.median(w[isi], 0)
    kaki = isi & (asas[..., 2] < 0.70)
    w[kaki] = w[kaki] * 0.35 + (rata * (w[kaki] @ T.LUM / (rata @ T.LUM))[:, None]) * 0.65
    lum = T.sebar(T.ambil(sumber, u, v, order=1) @ T.LUM, isi)
    xy = T.normal_drpd_tinggi(ndimage.gaussian_filter((lum - ndimage.gaussian_filter(lum, 5)) * 9 + 0.10 * T.sebar(b2, isi), 0.7), 1.0 * n / 2048 + 0.3)
    T.siap(k + '-badan', p, w, xy, 0.66 + 0.05 * b2 - 0.05 * b1, np.zeros((n, n)), ao, rata)
