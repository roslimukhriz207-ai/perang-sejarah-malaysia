"""Versi jauh setiap bahagian orang: `jauh_<bahagian>`, satu bahan dan satu gambar kecil untuk seluruh fail.

Bentuknya sama; bilangan segi tiga dikurangkan oleh mampat.mjs mengikut 'segi' pada setiap objek.
Warna pakaian dan kulit yang boleh ditukar tetap neutral di sini. Permainan mendarabkannya sebagai warna bucu.
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy import ndimage

import busana
import tekstur as T

N = 512                 # pada jarak 20 m satu piksel skrin ialah kira-kira 2 cm, jadi 512 sudah lebih daripada cukup
JARAK = 3               # piksel antara petak
# segi tiga untuk setiap bahagian; satu orang yang lengkap tidak melebihi 6,000
SEGI = {'kulit_badan': 750, 'kulit_': 850, 'mata_': 110, 'rambut_atas_': 260, 'rambut_': 300, 'rambut_british_a': 440,
        'baju_kurung': 1500, 'gaun': 1700, 'baju': 1150, 'kebaya': 1500, 'sarung': 520, 'selendang': 420, 'seluar': 560,
        'songkok': 150, 'beret': 200, 'topi': 200, 'ikat_kepala': 170, 'lencana': 30, 'pangkat': 50, 'tali_pinggang': 170, 'tali_dada': 300,
        'kantung_peluru': 170, 'beg': 180, 'stoking': 190, 'pembalut': 230, 'but': 380, 'kasut': 340,
        # lima kempen lain
        'kulit_penuh': 1100, 'jaket': 1150, 'baju_besi': 420, 'baju_besar': 1150, 'baju_polis': 1150, 'jubah': 1300, 'samping': 420, 'ikat_pinggang': 130, 'keris': 170,
        'topi_jaring': 260, 'topi_rimba': 220, 'topi_keluli': 200, 'topi_matahari': 220, 'topi_besi': 200, 'serban': 220, 'tengkolok': 220,
        'ves': 420, 'tanda_polis': 20, 'kelengkapan': 420, 'penutup_muka': 180, 'lilit_lengan': 40, 'tali_pedang': 320}
RAMBUT = {'wanita': 520, 'budak_l': 520, 'budak_p': 620}      # rambut yang tidak tersembunyi di bawah topi
MUTU = {'kulit_badan': 0.5, 'kulit_penuh': 0.5, 'kulit_': 0.55, 'mata_': 0.10, 'rambut': 0.22}     # piksel berbanding pakaian


def cari(jadual, nama, lalai=None):
    """Awalan paling panjang yang sepadan."""
    sepadan = [a for a in jadual if nama.startswith(a)]
    return jadual[max(sepadan, key=len)] if sepadan else lalai


def gambar(m):
    """(warna RGBA linear, AO) sesuatu bahan, sebagai tatasusunan dengan v ke atas."""
    asas = orm = None
    for n in m.node_tree.nodes:
        if n.type != 'TEX_IMAGE':
            continue
        nama = bpy.path.abspath(n.image.filepath)
        if n.image.colorspace_settings.name == 'sRGB':
            asas = nama
        elif nama.endswith('-orm.png'):
            orm = nama
    a = np.asarray(Image.open(asas).convert('RGBA'), dtype=np.float32)[::-1] / 255
    a = np.concatenate([linear(a[..., :3]), a[..., 3:]], -1)
    if orm:
        q = Image.open(orm).convert('RGB').getchannel(0).resize((a.shape[1], a.shape[0]), Image.BILINEAR)
        a[..., :3] *= (0.25 + 0.75 * np.asarray(q, dtype=np.float32)[::-1] / 255)[..., None]
    return asas, a


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)


def uv(o):
    q = np.empty(len(o.data.loops) * 2, np.float32)
    o.data.uv_layers['UVMap'].data.foreach_get('uv', q)
    return q.reshape(-1, 2)


def contoh(a, q):
    h, w = a.shape[:2]
    return a[np.clip((q[:, 1] * h).astype(int), 0, h - 1), np.clip((q[:, 0] * w).astype(int), 0, w - 1)]


def segi_tiga(o):
    """Bucu, gelung dan UV setiap segi tiga."""
    o.data.calc_loop_triangles()
    t = o.data.loop_triangles
    v, g = np.empty(len(t) * 3, np.int32), np.empty(len(t) * 3, np.int32)
    t.foreach_get('vertices', v)
    t.foreach_get('loops', g)
    p = np.array([x.co for x in o.data.vertices], np.float32)
    return p, v.reshape(-1, 3), uv(o)[g].reshape(-1, 3, 2)


def lukis_kening(kad, muka, a):
    """Kad kening dan bulu mata dilukis pada gambar muka, supaya versi jauh tidak memerlukan bahan lut sinar."""
    _, w = gambar(kad.data.materials[0])
    p, v, q = segi_tiga(kad)
    P, F, Q = segi_tiga(muka)
    pokok = BVHTree.FromPolygons([tuple(x) for x in P], [tuple(int(i) for i in f) for f in F])
    h, l = a.shape[:2]
    n = 14
    bari = np.array([((i + 1 / 3) / n, (j + 1 / 3) / n) for i in range(n) for j in range(n - i)])
    bari = np.c_[1 - bari.sum(1), bari]
    liput, jum = np.zeros((h, l), np.float32), np.zeros((h, l, 3), np.float32)
    for f, u in zip(v, q):
        warna = contoh(w, bari @ u)
        for x, c in zip((bari @ p[f])[warna[:, 3] > 0.2], warna[warna[:, 3] > 0.2]):
            titik, _, i, jauh = pokok.find_nearest(x)
            if jauh > 0.004:
                continue
            A = P[F[i]]
            k = np.linalg.lstsq(np.vstack([A.T, np.ones(3)]), np.r_[titik, 1], rcond=None)[0]
            s, t = k @ Q[i]
            y, z = min(int(t * h), h - 1), min(int(s * l), l - 1)
            if c[3] > liput[y, z]:
                liput[y, z], jum[y, z] = c[3], c[:3]
    lebar = ndimage.gaussian_filter(liput, 1.2)
    warna = ndimage.gaussian_filter(jum * liput[..., None], (1.2, 1.2, 0)) / np.maximum(lebar, 1e-4)[..., None]
    liput = np.clip(lebar * 1.6, 0, 0.9)[..., None]
    a[..., :3] = a[..., :3] * (1 - liput) + warna * liput


def susun(petak):
    """petak: {kunci: (lebar, tinggi) sebenar}. Pulangkan {kunci: (x, y, lebar, tinggi)} dengan skala sebesar yang muat dalam N."""
    def cuba(s):
        x = y = baris = 0
        hasil = {}
        for k, (w, h) in sorted(petak.items(), key=lambda e: -e[1][1]):
            w, h = max(8, int(w * s)), max(8, int(h * s))
            if x + w + 2 * JARAK > N:
                x, y, baris = 0, y + baris, 0
            if x + w + 2 * JARAK > N or y + h + 2 * JARAK > N:
                return None
            hasil[k] = (x + JARAK, y + JARAK, w, h)
            x, baris = x + w + 2 * JARAK, max(baris, h + 2 * JARAK)
        return hasil
    a, b = 0.0, 2.0
    for _ in range(24):
        c = (a + b) / 2
        a, b = (c, b) if cuba(c) else (a, c)
    return cuba(a)


TIMBUL = ('beg', 'tali_dada', 'tali_pinggang', 'kantung_peluru', 'ikat_kepala')      # nipis: ditebalkan supaya tidak tenggelam dalam baju


def bentuk(b, n, luar):
    """Ubah sedikit bentuk supaya lapisan tidak bertembung selepas segi tiganya dikurangkan. luar: kelim baju yang menutupi kain ini."""
    x = bmesh.new()
    x.from_mesh(b.data)
    p = x.faces.layers.int.get('panel')
    if p:       # lapisan gelap di dalam kelim hanya untuk pandangan dekat
        bmesh.ops.delete(x, geom=[f for f in x.faces if f[p] == busana.LAPIK], context='FACES')
    x.normal_update()
    if n.startswith(TIMBUL):
        arah = {v: v.normal.copy() for v in x.verts}
        for v, a in arah.items():
            v.co += a * 0.006
    if luar is not None:
        dalam = [v for v in x.verts if v.co.z > luar - 0.01]
        for v in dalam:
            r = math.hypot(v.co.x, v.co.y)
            if r > 0.05:
                v.co.xy *= 1 - 0.018 * min((v.co.z - luar + 0.01) / 0.03, 1) / r
    x.to_mesh(b.data)
    x.free()


def bina(k, bahagian, luar_dalam=()):
    """Buat jauh_<bahagian> untuk semua bahagian kecuali kening. Pulangkan namanya."""
    O = bpy.data.objects
    asal = {n: O[n] for n in bahagian if not n.startswith('kening_')}
    sumber, milik, kotak = {}, {}, {}
    for n, o in asal.items():
        s, a = gambar(o.data.materials[0])
        muka = n.startswith('kulit_') and n not in ('kulit_badan', 'kulit_penuh')
        if n.startswith('rambut'):       # kad rambut menjadi legap: buang kad yang hampir kosong, isi bahagian lut sinar dengan warna rambut
            legap = a[..., 3:]
            a[..., :3] = a[..., :3] * legap + (a[..., :3] * legap).sum((0, 1)) / legap.sum() * (1 - legap)
        if muka:
            lukis_kening(O['kening_' + n[6:]], o, a)
        sumber.setdefault(s, a)
        milik[n] = s
        q = uv(o)
        kiri, bawah, kanan, atas = *q.min(0), *q.max(0)
        x = kotak.get(s, (1, 1, 0, 0, 0))
        mutu = cari(MUTU, n, 1.0) * (sumber[s].shape[1] / 2048 if not n.startswith(('kulit_', 'mata_', 'rambut')) else 1)
        kotak[s] = (min(x[0], kiri), min(x[1], bawah), max(x[2], kanan), max(x[3], atas), max(x[4], mutu))
    petak = susun({s: ((c - a) * m * N, (d - b) * m * N) for s, (a, b, c, d, m) in kotak.items()})
    peta = np.zeros((N, N, 3), np.float32)
    ada = np.zeros((N, N), bool)
    for s, (x, y, w, h) in petak.items():
        a, b, c, d, _ = kotak[s]
        S = sumber[s]
        r = S[int(b * S.shape[0]):math.ceil(d * S.shape[0]), int(a * S.shape[1]):math.ceil(c * S.shape[1]), :3]
        saluran = [np.asarray(Image.fromarray(r[..., i]).resize((w, h), Image.BOX if r.shape[1] >= w else Image.BILINEAR)) for i in range(3)]
        peta[y:y + h, x:x + w] = np.stack(saluran, -1)
        ada[y:y + h, x:x + w] = True
    i = ndimage.distance_transform_edt(~ada, return_distances=False, return_indices=True)
    fail = T.GAMBAR / f'{k}-jauh.png'
    Image.fromarray((np.clip(srgb(peta[tuple(i)]), 0, 1) * 255 + 0.5).astype(np.uint8)[::-1]).save(fail)
    bahan = T.bahan('jauh', fail, kasar=0.85)
    nama = []
    for n, o in asal.items():
        b = o.copy()
        b.data = o.data.copy()
        b.name = b.data.name = 'jauh_' + n
        bpy.context.scene.collection.objects.link(b)
        for x in [x for x in b.keys()]:
            del b[x]
        if n.startswith('rambut'):
            buang_kosong(b)
        kelim = [min(v.co.z for v in O[a].data.vertices) for a, c in luar_dalam if c == n]
        bentuk(b, n, max(kelim) if kelim else None)
        q = uv(b)
        x, y, w, h = petak[milik[n]]
        a, c, d, e, _ = kotak[milik[n]]
        q[:, 0] = (x + (q[:, 0] - a) / (d - a) * w) / N
        q[:, 1] = (y + (q[:, 1] - c) / (e - c) * h) / N
        b.data.uv_layers['UVMap'].data.foreach_set('uv', q.ravel())
        b.data.materials.clear()
        b.data.materials.append(bahan)
        b['segi'] = RAMBUT[k] if n.startswith('rambut_') and k in RAMBUT else cari(SEGI, n)
        nama.append(b.name)
    return nama


def buang_kosong(o):
    _, a = gambar(o.data.materials[0])
    b = bmesh.new()
    b.from_mesh(o.data)
    u = b.loops.layers.uv['UVMap']
    buang = []
    for f in b.faces:
        q = np.array([l[u].uv for l in f.loops])
        w = np.random.default_rng(f.index).dirichlet(np.ones(len(q)), 12)
        if contoh(a, w @ q)[:, 3].mean() < 0.3:
            buang.append(f)
    bmesh.ops.delete(b, geom=buang, context='FACES')
    b.to_mesh(o.data)
    b.free()
