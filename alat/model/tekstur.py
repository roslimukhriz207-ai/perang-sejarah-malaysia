"""Tekstur konstabel: buang kulit yang tertutup, susun UV, bakar lipatan kain, kemudian lukis warna, normal dan ORM.

Selepas peringkat ini, gambar kulit hanya mengandungi muka, leher, lengan, tangan dan lutut. Kawasan lain diisi satu warna rata.
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

import butiran as B
import jala
from badan import KERJA, LEHER, MH, RAMBUT, SUMBER

PH = SUMBER / 'polyhaven'
GAMBAR = KERJA / 'tekstur'
LUM = np.array([0.2126, 0.7152, 0.0722])


def linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def heks(h):
    return linear(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)


def baca_gambar(fail, mod='RGB'):
    """Baris 0 = bawah, supaya selari dengan koordinat UV."""
    return np.asarray(Image.open(fail).convert(mod), dtype=np.float32)[::-1] / 255


def titik_legap(fail):
    """UV di tengah kawasan paling legap pada gambar lut sinar."""
    a = ndimage.uniform_filter(baca_gambar(fail, 'RGBA')[..., 3], 41, mode='constant')
    y, x = np.unravel_index(a.argmax(), a.shape)
    return (x + 0.5) / a.shape[1], (y + 0.5) / a.shape[0]


def tulis(nama, a):
    GAMBAR.mkdir(parents=True, exist_ok=True)
    a = np.clip(np.nan_to_num(a), 0, 1)
    Image.fromarray((a[::-1] * 255 + 0.5).astype(np.uint8)).save(GAMBAR / (nama + '.png'), compress_level=1)


def ambil(img, u, v, order=1, ulang=False):
    """Sampel gambar pada UV (u, v)."""
    h, w = img.shape[:2]
    k = [v * h - 0.5, u * w - 0.5]
    mod = 'grid-wrap' if ulang else 'nearest'
    if img.ndim == 2:
        return ndimage.map_coordinates(img, k, order=order, mode=mod)
    return np.stack([ndimage.map_coordinates(img[..., c], k, order=order, mode=mod) for c in range(img.shape[2])], -1)


# ---------- susun UV ----------
def susun(objek_, berat=lambda o, muka: 1.0, jarak=0.006):
    """Susun semua pulau UV beberapa objek ke dalam satu petak 0..1. UV asal disimpan dalam lapisan 'asal'. Pulangkan skala."""
    senarai, jala_ = [], []
    for o in objek_:
        b = jala.baca(o)
        b.faces.ensure_lookup_table()
        uv = b.loops.layers.uv.active
        asal = b.loops.layers.uv.get('asal') or b.loops.layers.uv.new('asal')
        uv = b.loops.layers.uv[o.data.uv_layers.active.name]
        putar = b.faces.layers.int.get('putar') or b.faces.layers.int.new('putar')
        for f in b.faces:
            for l in f.loops:
                l[asal].uv = l[uv].uv
        for p in jala.pulau(b, uv):
            q = np.array([l[uv].uv for f in p for l in f.loops])
            senarai.append((p, uv, putar, q.min(0), np.ptp(q, 0) * berat(o, p), berat(o, p)))
        jala_.append((o, b))

    def cuba(s):
        x = y = jarak
        tinggi, letak = 0.0, []
        for i, (_, _, _, _, z, _) in sorted(enumerate(senarai), key=lambda t: -min(t[1][4])):
            w, h = z * s
            pusing = h > w
            if pusing:
                w, h = h, w
            if x + w + jarak > 1:
                x, y, tinggi = jarak, y + tinggi + jarak, 0.0
            if x + w + jarak > 1 or y + h + jarak > 1:
                return None
            letak.append((i, x, y, pusing))
            x, tinggi = x + w + jarak, max(tinggi, h)
        return letak
    lo, hi = 0.0, 20.0
    for _ in range(40):
        s = (lo + hi) / 2
        lo, hi = (s, hi) if cuba(s) else (lo, s)
    for i, x, y, pusing in cuba(lo):
        p, uv, putar, mula, z, k = senarai[i]
        for f in p:
            f[putar] = int(pusing)
            for l in f.loops:
                a = (l[uv].uv - Vector(mula)) * lo * k
                l[uv].uv = (x + z[1] * lo - a.y, y + a.x) if pusing else (x + a.x, y + a.y)
    for o, b in jala_:
        b.to_mesh(o.data)
        b.free()
    return lo


def lukis(objek_, n, kelim=False):
    """Raster jala ke dalam petak UV: untuk setiap piksel, nombor objek, panel, kedudukan 3D, UV asal dan putaran."""
    p = dict(objek=np.full((n, n), -1, np.int16), panel=np.full((n, n), -1, np.int16), putar=np.zeros((n, n), bool), kedudukan=np.zeros((n, n, 3), np.float32), asal=np.zeros((n, n, 2), np.float32), normal=np.zeros((n, n, 3), np.float32), asas=np.zeros((n, n, 3), np.float32))
    for nombor, o in enumerate(objek_):
        me = o.data
        me.calc_loop_triangles()
        t = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('loops', t)
        t = t.reshape(-1, 3)
        m = np.empty(len(me.loop_triangles), np.int32)
        me.loop_triangles.foreach_get('polygon_index', m)
        u, a = np.empty(len(me.loops) * 2, np.float32), np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers.active.data.foreach_get('uv', u)
        me.uv_layers['asal'].data.foreach_get('uv', a)
        u, a = u.reshape(-1, 2), a.reshape(-1, 2)
        lv = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', lv)
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        vn = np.array([v.normal for v in me.vertices], np.float32)
        rujuk = co
        if 'asas' in me.attributes:
            rujuk = np.empty(len(me.vertices) * 3, np.float32)
            me.attributes['asas'].data.foreach_get('vector', rujuk)
            rujuk = rujuk.reshape(-1, 3)
        pn = np.zeros(len(me.polygons), np.int32)
        if 'panel' in me.attributes:
            me.attributes['panel'].data.foreach_get('value', pn)
        pt = np.zeros(len(me.polygons), np.int32)
        me.attributes['putar'].data.foreach_get('value', pt)
        for k in range(len(t)):
            if pn[m[k]] == B.KELIM and not kelim:
                continue
            q = u[t[k]] * n - 0.5
            lo, hi = np.maximum(np.floor(q.min(0)).astype(int), 0), np.minimum(np.ceil(q.max(0)).astype(int), n - 1)
            if (hi < lo).any():
                continue
            d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
            if abs(d) < 1e-9:
                continue
            X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
            w1 = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / d
            w2 = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
            w0 = 1 - w1 - w2
            di = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
            if not di.any():
                continue
            y, x = Y[di], X[di]
            w = np.stack([w0[di], w1[di], w2[di]], 1).astype(np.float32)
            p['objek'][y, x], p['panel'][y, x], p['putar'][y, x] = nombor, pn[m[k]], pt[m[k]] > 0
            p['kedudukan'][y, x], p['asal'][y, x], p['normal'][y, x] = w @ co[lv[t[k]]], w @ a[t[k]], w @ vn[lv[t[k]]]
            p['asas'][y, x] = w @ rujuk[lv[t[k]]]
    p['isi'] = p['objek'] >= 0
    return p


def sebar(img, isi, jauh=10, rata=None):
    """Lanjutkan warna tepi pulau ke luar sejauh beberapa piksel; selebihnya satu warna rata."""
    d, (iy, ix) = ndimage.distance_transform_edt(~isi, return_indices=True)
    keluar = img[iy, ix]
    if rata is not None:
        keluar[d > jauh] = rata
    return keluar


def bising(n, saiz, benih, oktaf=4):
    """Hingar lembut -1..1 yang boleh dibaca pada mana-mana kedudukan 3D: pulangkan fungsi."""
    r = np.random.default_rng(benih)
    kubus = [r.normal(size=(24, 24, 24)).astype(np.float32) for _ in range(oktaf)]

    def f(p):
        jum = 0
        for i, k in enumerate(kubus):
            jum = jum + ndimage.map_coordinates(k, [p[..., a] / saiz * 2 ** i for a in range(3)], order=1, mode='grid-wrap') / 1.7 ** i
        return jum / 1.6
    return f


def normal_drpd_tinggi(h, kuat):
    """Ketinggian (dalam piksel) kepada kecerunan normal X, Y."""
    return np.stack([-(np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2], -1) * kuat


def cantum(xy):
    z = np.ones(xy.shape[:2] + (1,), np.float32)
    n = np.concatenate([xy, z], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


# ---------- kulit ----------
def potong_kulit(badan, pakaian, songkok):
    """Jala 'kulit' yang tinggal: kepala, leher hingga bukaan kolar, lengan dari dalam kelim, lutut antara seluar dan stoking."""
    b = jala.kumpulan(badan, 'body')
    # kaki dan lengan dipotong pada satah yang tepat: 2-2.5 cm di dalam kelim
    kaki = lambda f: abs(f.calc_center_median().x) < 0.30 and f.calc_center_median().z < 0.80
    jala.potong(b, (0, 0, 0.412), (0, 0, -1), kaki)
    jala.potong(b, (0, 0, 0.516), (0, 0, 1), kaki)
    for s in (1, -1):
        siku, d = Vector((0.334 * s, -0.011, 1.134)), Vector((0.157 * s, 0, -0.178)).normalized()
        jala.potong(b, siku - d * 0.075, -d, lambda f: f.calc_center_median().x * s > 0.20 and f.calc_center_median().z > 1.05)
    b.normal_update()
    pokok = jala.bvh(*pakaian)

    def tertutup(v):
        x, y, z = v.co
        if z < 0.52 or abs(x) > 0.215:
            return False
        if z < 1.27:
            return True
        if z > songkok.bawah(y) + 0.012 and z > 1.5:
            return True
        if z > 1.43:
            return False
        kena, _, _, _ = pokok.ray_cast(v.co + v.normal * 0.0005, v.normal, 0.09)
        return kena is not None
    tutup = {v: tertutup(v) for v in b.verts}
    # buang titik terpencil yang tersilap dianggap kelihatan
    for _ in range(3):
        for v in b.verts:
            j = [tutup[e.other_vert(v)] for e in v.link_edges]
            if not tutup[v] and sum(j) > len(j) * 0.6:
                tutup[v] = True
    nampak = np.array([v.co for v in b.verts if not tutup[v]])
    pokok2 = cKDTree(nampak)
    buang = [v for v in b.verts if tutup[v] and pokok2.query(v.co)[0] > (0.045 if v.co.z < 1.5 else 0.022)]
    bmesh.ops.delete(b, geom=buang, context='VERTS')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    # had tegas: tiada permukaan batang badan atau paha di bawah pakaian
    d = b.verts.layers.deform.active
    nama = {g.index: g.name for g in badan.vertex_groups}

    def utama(v):
        w = {nama[i]: x for i, x in v[d].items() if nama[i] in jala.TULANG}
        return max(w, key=w.get) if w else ''
    langgar = [v for v in b.verts if utama(v) in ('Root', 'pelvis', 'spine_01', 'spine_02') or (utama(v) == 'spine_03' and v.co.z < 1.285) or (utama(v).startswith('thigh_') and v.co.z > 0.518)]
    bmesh.ops.delete(b, geom=langgar, context='VERTS')
    # bahagian dalam mulut tidak pernah kelihatan
    uv = b.loops.layers.uv.active
    for p in jala.pulau(b, uv):
        c = np.array([v.co for f in p for v in f.verts])
        dalam_mulut = len(p) < 600 and abs(c[:, 0]).max() < 0.05 and c[:, 2].min() > 1.40 and c[:, 2].max() < 1.53 and c[:, 1].max() < -0.02
        # kantung di belakang bola mata juga tidak kelihatan; tinggalkan jalur 4 mm di tepi kelopak
        kantung_mata = len(p) < 400 and c[:, 2].min() > 1.50 and c[:, 2].max() < 1.60 and abs(c[:, 0]).max() < 0.06
        if kantung_mata:
            depan = c[:, 1].min()
            bmesh.ops.delete(b, geom=[f for f in p if f.calc_center_median().y > depan + 0.012], context='FACES')
        if dalam_mulut or len(p) < 12:
            bmesh.ops.delete(b, geom=p, context='FACES')
    o = jala.objek('kulit', b)
    jala.pindah_berat(badan, o)
    return o


def ringkas(o, nisbah, pilih=None):
    """Kurangkan segi tiga. pilih(titik): hanya kawasan ini."""
    m = o.modifiers.new('ringkas', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = nisbah, False
    if pilih:
        g = o.vertex_groups.new(name='_ringkas')
        g.add([v.index for v in o.data.vertices if pilih(v.co)], 1.0, 'REPLACE')
        m.vertex_group = '_ringkas'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    if pilih:
        o.vertex_groups.remove(o.vertex_groups['_ringkas'])


def berat_kulit(o, muka):
    z = max(v.co.z for v in muka[0].verts)
    return 1.5 if z > 1.40 else 1.0


def titik_kad(o, alfa, had=0.35, langkah=1):
    """Titik 3D pada kad rambut atau kening yang legap."""
    p = lukis_ringkas(o, 512)
    a = ambil(alfa, *np.moveaxis(p[1], -1, 0))
    return p[0][a > had][::langkah]


def lukis_ringkas(o, n):
    """Kedudukan 3D dan UV bagi titik yang ditabur sekata di atas permukaan."""
    me = o.data
    me.calc_loop_triangles()
    uv = me.uv_layers.active.data
    r = np.random.default_rng(3)
    titik, koord = [], []
    for t in me.loop_triangles:
        c = np.array([me.vertices[i].co for i in t.vertices])
        u = np.array([uv[i].uv for i in t.loops])
        k = max(4, int(t.area * 4e6))
        w = r.dirichlet((1, 1, 1), k)
        titik.append(w @ c)
        koord.append(w @ u)
    return np.concatenate(titik), np.concatenate(koord)


def nada_kulit(sumber, u, v):
    """Warna kulit konstabel (linear) daripada gambar kulit CC0."""
    w = linear(np.clip(ambil(sumber, u, v, order=3), 0, 1)) * np.array([0.60, 0.47, 0.38])
    lum = (w @ LUM)[..., None]
    return (lum + (w - lum) * 0.90) * 0.90                      # kurang jingga, sedikit lebih gelap


KONSTABEL = dict(kulit='young_asian_male', nada=(1, 1, 1), janggut=1.0, tebal=1.0, kening='eyebrow006', rambut='short04')


def gambar_kulit(nama):
    return next((MH / 'skins' / nama).glob('*.png'))


def nada_kepala(p, w, kepala):
    """Nada tengah kulit muka, tanpa bibir dan bulu."""
    m = kepala & (p['asas'][..., 1] < -0.05)
    return np.median(w[m], 0)


def _garis_leher(z):
    """1 di garis sambungan leher, 0 dari 4 cm di atas dan di bawahnya. z: ketinggian pada badan konstabel."""
    t = np.clip(np.abs(z - LEHER - 0.010) / 0.040, 0, 1)
    return 1 - t * t * (3 - 2 * t)


# warna rambut selain hitam (sRGB)
BULU = {'perang': (0.36, 0.26, 0.17), 'perang_tua': (0.22, 0.155, 0.11), 'merah': (0.46, 0.27, 0.16), 'beruban': (0.33, 0.32, 0.31)}


def tekstur_kulit(kulit, kening, bulu_mata, rambut, n=2048, wajah=KONSTABEL, nama='kulit', nada_rujukan=None, jambang=()):
    """Warna dan normal kulit satu orang. Ukuran pada muka dibaca pada titik yang sama di muka konstabel ('asas').
    nada_rujukan: nada muka konstabel; semua gambar kulit disamakan kepadanya dahulu, kemudian didarab dengan wajah['nada']."""
    p = lukis([kulit], n)
    isi, pos, asas = p['isi'], p['kedudukan'], p['asas']
    u, v = p['asal'][..., 0], p['asal'][..., 1]
    sumber = baca_gambar(gambar_kulit(wajah['kulit']))
    w = nada_kulit(sumber, u, v)
    x, y, z = asas[..., 0], asas[..., 1], asas[..., 2]
    kepala = isi & (z > 1.40)
    if nada_rujukan is not None:
        w = w * (nada_rujukan / nada_kepala(p, w, kepala))
    w = w * np.array(wajah['nada'])
    # bibir: kurangkan merah
    nisbah = w[..., 0] / np.maximum(w[..., 1], 1e-4)
    biasa = np.median(nisbah[kepala])
    merah = ndimage.gaussian_filter(np.clip((nisbah / biasa - 1.10) / 0.22, 0, 1) * kepala * (np.abs(x) < 0.034) * (z < 1.505) * (z > 1.465) * (y < -0.09), 2)
    kulit_purata = np.median(w[kepala], 0)
    w = w * (1 - merah[..., None] * 0.70) + (kulit_purata * np.array([0.66, 0.50, 0.46])) * merah[..., None] * 0.70
    # bayang janggut yang dicukur, warna tidak sekata dan bintik halus
    b1, b2 = bising(n, 0.030, 5)(pos), bising(n, 0.004, 6, 3)(pos)
    janggut = np.exp(-(((z - 1.462) / 0.020) ** 2)) * (y < -0.055) * kepala * wajah['janggut']
    w *= (1 + 0.045 * b1 + 0.030 * b2)[..., None]
    w *= 1 - janggut[..., None] * np.array([0.10, 0.075, 0.05])
    if nada_rujukan is not None:        # di garis leher, muka dan badan bertemu pada satu warna rata yang sama
        t = _garis_leher(z) * kepala
        rata_leher = nada_rujukan * np.array(wajah['nada']) * (1 + 0.045 * b1 + 0.030 * b2)[..., None]
        w = w * (1 - t[..., None]) + rata_leher * t[..., None]
    # kening dan garis rambut: warna lembut di bawah kad supaya tepinya tidak keras
    bulu = wajah.get('bulu', 'hitam')
    gelap, gelap_kening = ((0.012, 0.009, 0.008), (0.016, 0.012, 0.010)) if bulu == 'hitam' else (tuple(linear(np.array(BULU[bulu])) * 0.90), tuple(linear(np.array(BULU[bulu])) * 0.70))
    for o in jambang:       # kulit di bawah misai dan janggut: gelap lembut supaya celah antara helai tidak cerah
        t = np.array([v.co for v in o.data.vertices])
        t = t[cKDTree(pos[kepala][::7]).query(t)[0] < 0.006]
        d = np.full((n, n), 9.0, np.float32)
        d[kepala] = cKDTree(t).query(pos[kepala], k=6, distance_upper_bound=0.02)[0][:, 5]       # titik keenam: helai yang bersendirian tidak meninggalkan bintik
        k = ndimage.gaussian_filter(np.exp(-(np.minimum(d, 0.05) / 0.0055) ** 2) * 0.62, 5 * n / 1280)
        w = w * (1 - k[..., None]) + np.array(gelap) * k[..., None]
    fail = {'kening': MH / f"eyebrows/{wajah['kening']}/{wajah['kening']}.png", 'bulu_mata': MH / 'eyelashes/eyelashes01/eyelashes01.png', 'rambut': MH / 'hair/{0}/{0}_diffuse.png'.format(RAMBUT[wajah['rambut']])}
    for o, jenis, had, jejari, kuat in ((bulu_mata, 'bulu_mata', 0.4, 0.0010, 0.45), (rambut, 'rambut', 0.5, 0.0050, 0.85)):
        t = titik_kad(o, baca_gambar(fail[jenis], 'RGBA')[..., 3], had)
        if jenis == 'rambut':       # helai yang jatuh jauh dari kulit tidak menggelapkannya
            t = t[cKDTree(pos[kepala][::7]).query(t)[0] < 0.012]
        d = np.full((n, n), 9.0, np.float32)
        d[kepala] = cKDTree(t).query(pos[kepala], distance_upper_bound=0.02)[0]
        r = np.where((y > 0.0) & (z < 1.56), jejari * 1.9, jejari) if jenis == 'rambut' else jejari     # tengkuk yang dicukur nipis
        k = np.exp(-(np.minimum(d, 0.05) / r) ** 2) * kuat
        w = w * (1 - k[..., None]) + np.array(gelap if jenis == 'rambut' else (0.012, 0.009, 0.008)) * k[..., None]
    # kening penuh: lengkung mengikut kad, tebal di pangkal dan menirus ke hujung, dilukis helai demi helai
    t = titik_kad(kening, baca_gambar(fail['kening'], 'RGBA')[..., 3], 0.3)
    ax = np.abs(t[:, 0])
    x0, x1 = np.percentile(ax, 1), np.percentile(ax, 99)
    lengkung = np.polyfit(ax, t[:, 2], 3)
    mx, mz = np.abs(pos[..., 0]), pos[..., 2]
    s = np.clip((mx - x0) / (x1 - x0), -0.2, 1.2)
    tengah = np.polyval(lengkung, np.clip(mx, x0, x1)) - 0.0022 * (1 - 0.6 * s)
    tebal = 0.0054 * (1 - 0.60 * np.clip(s, 0, 1) ** 1.5) * wajah['tebal']
    dy = (mz - tengah) / tebal
    condong = mx * (0.35 + 0.65 * np.clip(s, 0, 1)) * 2600 - mz * 2300 * (1.15 - np.clip(s, 0, 1))
    helai = 0.80 + 0.30 * np.sin(condong + 1.6 * b2) * np.cos(condong * 0.37 + b2)
    k = np.exp(-np.abs(dy) ** 2.6) * np.clip((s + 0.03) / 0.10, 0, 1) * np.clip((1.05 - s) / 0.12, 0, 1) * helai * kepala * (y < -0.05)
    k = np.clip(k * 1.1, 0, 0.92)
    w = w * (1 - k[..., None]) + np.array(gelap_kening) * k[..., None]
    rata = np.median(w[isi], 0)
    lutut = isi & (z < 0.70)            # lutut: kurangkan merah daripada gambar asal
    w[lutut] = w[lutut] * 0.35 + (rata * (w[lutut] @ LUM / (rata @ LUM))[:, None]) * 0.65
    dalam = ndimage.label(isi)[0]       # tisu di belakang kelopak mata: satu warna gelap rata
    for i in range(1, dalam.max() + 1):
        m = dalam == i
        if asas[m][:, 2].min() > 1.50 and asas[m][:, 2].max() < 1.60 and np.abs(asas[m][:, 0]).max() < 0.06:
            w[m] = np.array([0.10, 0.045, 0.035])
    warna = sebar(w, isi, 10, rata)
    tulis(nama + '-warna', srgb(warna))
    # normal: liang dan garis halus daripada gambar kulit
    k = ambil(sumber, u, v, order=1) @ LUM
    k = sebar(k, isi)
    tinggi = (k - ndimage.gaussian_filter(k, 5)) * 9 + 0.10 * sebar(b2, isi)
    xy = normal_drpd_tinggi(ndimage.gaussian_filter(tinggi, 0.7), 1.0)
    xy[~isi] = 0
    tulis(nama + '-normal', cantum(xy))
    # kasar: dahi, hidung dan bibir lebih berminyak
    kilat = kepala * np.exp(-(x / 0.030) ** 2) * (y < -0.09)
    kasar = 0.66 - 0.12 * kilat - 0.05 * merah + 0.05 * b2 - 0.05 * b1
    return p, kasar


# ---------- bakar ----------
def _bahan_bakar(o, img):
    m = bpy.data.materials.new('bakar')
    m.use_nodes = True
    t = m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image = img
    m.node_tree.nodes.active = t
    o.data.materials.clear()
    o.data.materials.append(m)


def _tanpa(o, panel_kekal=None):
    """Salinan tanpa lipatan kelim (atau dengan panel tertentu sahaja)."""
    k = bpy.data.objects.new('_bakar', o.data.copy())
    bpy.context.scene.collection.objects.link(k)
    if 'panel' in o.data.attributes:
        b = jala.baca(k)
        lp = b.faces.layers.int['panel']
        bmesh.ops.delete(b, geom=[f for f in b.faces if f[lp] == B.KELIM or (panel_kekal is not None and f[lp] != panel_kekal)], context='FACES')
        b.to_mesh(k.data)
        b.free()
    return k


def bakar(nama, objek_, n, jenis, tinggi=None, sampel=48, petak=None):
    """Bakar objek ke dalam satu gambar. `petak` ialah semua objek yang berkongsi gambar itu (biasanya sama dengan objek_)."""
    petak = petak or objek_
    p = lukis(petak, n)
    milik = np.where(p['isi'], p['objek'], -1)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_denoising = sampel, False
    if sc.world is None:
        sc.world = bpy.data.worlds.new('dunia')
    sc.world.light_settings.distance = 0.22
    img = bpy.data.images.new(nama, n, n, float_buffer=True, is_data=True)
    img.generated_color = (0.5, 0.5, 1, 1) if jenis == 'NORMAL' else (1, 1, 1, 1)
    sembunyi = {o: o.hide_render for o in bpy.data.objects}
    a, dulu = np.empty(n * n * 4, np.float32), np.empty(n * n * 4, np.float32)
    for o in objek_:
        img.pixels.foreach_get(dulu)
        k = _tanpa(o, B.KAIN if tinggi else None)
        _bahan_bakar(k, img)
        o.hide_render = True
        bpy.ops.object.select_all(action='DESELECT')
        k.select_set(True)
        if tinggi:
            s = _tanpa(tinggi, B.KAIN)
            for q in s.data.polygons:
                q.use_smooth = True
            s.select_set(True)
        bpy.context.view_layer.objects.active = k
        pilihan = dict(use_selected_to_active=True, cage_extrusion=0.006, max_ray_distance=0.03) if tinggi else {}
        bpy.ops.object.bake(type=jenis, margin=6, use_clear=False, **pilihan)
        # sempadan 6 piksel objek ini tidak boleh menindih petak objek lain
        img.pixels.foreach_get(a)
        lain = ((milik >= 0) & (milik != petak.index(o))).ravel()
        a.reshape(-1, 4)[lain] = dulu.reshape(-1, 4)[lain]
        img.pixels.foreach_set(a)
        o.hide_render = sembunyi[o]
        bpy.data.objects.remove(k)
        if tinggi:
            bpy.data.objects.remove(s)
    img.pixels.foreach_get(a)
    KERJA.mkdir(parents=True, exist_ok=True)
    np.save(KERJA / (nama + '.npy'), a.reshape(n, n, 4)[..., :3])


# ---------- lukis kain, kulit lembu dan logam ----------
def _mm(p, skala_px):
    """Jarak setiap piksel dari tepi pulau, dalam milimeter."""
    return ndimage.distance_transform_edt(p['isi']) / skala_px * 1000


def _putar(xy, putar):
    return np.where(putar[..., None], np.stack([-xy[..., 1], xy[..., 0]], -1), xy)


def _tile(nama, p, saiz, jenis):
    u, v = p['asal'][..., 0] / saiz, p['asal'][..., 1] / saiz
    a = ambil(baca_gambar(PH / (nama + '_' + jenis + '.jpg')), u, v, ulang=True)
    if jenis == 'nor_gl':
        n = a * 2 - 1
        return _putar(n[..., :2] / np.maximum(n[..., 2:], 0.2), p['putar'])
    return a


def _jahitan(p, mm, jarak, lebar=0.45, langkah=0.0034):
    """Jahitan putus-putus pada jarak tertentu dari tepi."""
    dash = np.sin((p['asal'][..., 0] + p['asal'][..., 1]) * 2 * math.pi / langkah) > -0.35
    return np.exp(-((mm - jarak) / lebar) ** 2) * dash


JAHIT = {B.KAIN: 3.2, B.KOLAR: 5.0, B.LAPEL: 5.0, B.BELAH: 3.0, B.POKET: 2.2, B.PENUTUP: 4.0, B.TALI_BAHU: 3.5}


def kain(p, skala_px, bakar_n, benih):
    """Dril khaki: tenunan, jahitan, kedut kecil di sepanjang jahitan dan warna yang pudar tidak sekata. Warna neutral."""
    n = p['isi'].shape[0]
    mm = _mm(p, skala_px)
    pos = p['kedudukan']
    # jahitan pada kain utama diukur pada badan, bukan pada tepi UV, supaya garisnya lurus: lubang lengan, kelim lengan dan kelim seluar
    utama = p['panel'] == B.KAIN
    ax, az = np.abs(pos[..., 0]), pos[..., 2]
    baju_ = az > 1.03
    garis = np.where(baju_, np.abs(ax - 0.186) * 1000, 1e3)
    hujung = ((ax - 0.334) * 0.6615 - (az - 1.134) * 0.75 + 0.071) * 1000        # 2 cm dari hujung lengan
    garis = np.minimum(garis, np.where(baju_, np.abs(hujung) + JAHIT[B.KAIN], 1e3))
    if (utama & ~baju_).any():
        kaki = float(np.percentile(az[utama & ~baju_], 0.2)) + 0.026
        garis = np.minimum(garis, np.where(baju_, 1e3, np.abs(az - kaki) * 1000 + JAHIT[B.KAIN]))
    mm = np.where(utama, garis, mm)
    b1, b2 = bising(n, 0.16, benih)(pos), bising(n, 0.012, benih + 1, 3)(pos)
    jahit, tepi = np.zeros((n, n), np.float32), np.zeros((n, n), np.float32)
    for panel, jarak in JAHIT.items():
        m = p['panel'] == panel
        jahit[m] = _jahitan(p, mm, jarak)[m]
        tepi[m] = np.exp(-(mm[m] / (1.0 if panel == B.KAIN else 1.6)) ** 2)
    butang = p['panel'] == B.BUTANG
    kedut = np.exp(-(mm / 9) ** 2) * b2 * ~butang
    # kedut kain: rabung tajam, lebih banyak di pinggang, ketiak dan celah kaki
    x, y, z = np.moveaxis(pos, -1, 0)
    lipat = (1 - np.abs(np.clip(bising(n, 0.055, benih + 2, 2)(pos * np.array([1.0, 1.0, 0.62])), -1, 1))) ** 3
    banyak = 0.30 + 0.9 * np.exp(-((z - 1.075) / 0.035) ** 2) + 0.8 * np.exp(-(((np.abs(x) - 0.185) / 0.05) ** 2 + ((z - 1.22) / 0.06) ** 2)) + 0.9 * np.exp(-((x / 0.10) ** 2 + ((z - 0.86) / 0.07) ** 2)) + 0.4 * np.exp(-((z - 0.60) / 0.06) ** 2)
    lipat = ndimage.gaussian_filter(lipat * banyak * (p['panel'] == B.KAIN), 2.0)
    tinggi = (0.9 * jahit + 0.8 * kedut - 1.3 * tepi * (p['panel'] == B.KAIN) - 0.8 * np.exp(-((mm - np.vectorize(lambda k: JAHIT.get(k, 3))(p['panel'])) / 1.2) ** 2)) * p['isi']
    xy = normal_drpd_tinggi(ndimage.gaussian_filter(tinggi, 0.6), 0.55)
    xy += normal_drpd_tinggi(lipat, 3.2 * skala_px / 1700)
    xy += _tile('denim_fabric_03', p, 0.60, 'nor_gl') * 0.45 * ~butang[..., None]
    xy += 0.05 * np.stack([b2, np.roll(b2, 9, 0)], -1) * ~butang[..., None]
    if bakar_n is not None:
        q = bakar_n * 2 - 1
        q = q[..., :2] / np.maximum(q[..., 2:], 0.25)
        q[~((p['panel'] == B.KAIN) & p['isi'])] = 0
        xy += q * 1.5
    arm = _tile('denim_fabric_03', p, 0.60, 'arm')
    benang = arm[..., 0] - ndimage.gaussian_filter(arm[..., 0], 6)
    bahu = np.clip(p['normal'][..., 2], 0, 1)
    k = 0.86 + 0.05 * b1 + 0.025 * b2 + 0.22 * benang + 0.05 * bahu + 0.06 * tepi * (p['panel'] != B.KAIN) - 0.10 * jahit
    k -= 0.10 * np.exp(-((mm - 1.0) / 0.8) ** 2) * (p['panel'] == B.KAIN)
    warna = np.repeat(np.where(butang, 0.50, k)[..., None], 3, -1)
    kasar = np.where(butang, 0.45, 0.86 + 0.05 * b1)
    return warna, xy, kasar


def siap(nama, p, warna, xy, kasar, logam, ao, rata):
    isi = p['isi']
    tulis(nama + '-warna', srgb(sebar(warna, isi, 12, rata)))
    xy = xy.copy()
    xy[~isi] = 0
    tulis(nama + '-normal', cantum(np.clip(xy, -1.6, 1.6)))
    n = ao.shape[0]
    f = isi.shape[0] // n
    kecil = lambda a: sebar(a, isi)[::f, ::f] if f == 1 else ndimage.uniform_filter(sebar(np.asarray(a, np.float32), isi), f)[f // 2::f, f // 2::f]
    tulis(nama + '-orm', np.stack([ao[..., 0], kecil(kasar), kecil(logam)], -1))


def tekstur_baju(baju, skala, n=2048):
    p = lukis([baju], n)
    warna, xy, kasar = kain(p, skala * n, np.load(KERJA / 'baju-n.npy'), 11)
    siap('baju', p, warna, xy, kasar, np.zeros((n, n)), np.load(KERJA / 'baju-ao.npy'), np.array([0.85] * 3))


def tekstur_lain(objek_, berat, skala, n=2048):
    p = lukis(objek_, n)
    nama = [o.name for o in objek_]
    ialah = lambda x: p['objek'] == nama.index(x)
    px = np.ones((n, n), np.float32) * skala * n
    for i, x in enumerate(nama):
        px[p['objek'] == i] *= berat[x]
    mm = ndimage.distance_transform_edt(p['isi']) / px * 1000
    pos, a = p['kedudukan'], p['asal']
    b1, b2, b3 = bising(n, 0.05, 21)(pos), bising(n, 0.008, 22, 3)(pos), bising(n, 0.0022, 23, 2)(pos)
    warna, xy, kasar = kain(p, skala * n * berat['seluar'], np.load(KERJA / 'lain-n.npy'), 31)
    logam = np.zeros((n, n), np.float32)

    def isi(m, w, r, h=None, kuat=1.0, met=0.0, tambah=None):
        """Lukis satu bahan pada kawasan m: warna w (n,n,3), kasar r, ketinggian h."""
        warna[m] = np.broadcast_to(w, (n, n, 3))[m]
        kasar[m] = np.broadcast_to(r, (n, n))[m]
        logam[m] = np.broadcast_to(met, (n, n))[m]
        t = np.zeros((n, n, 2), np.float32)
        if h is not None:
            t += normal_drpd_tinggi(h * m, kuat)
        if tambah is not None:
            t += tambah
        xy[m] = t[m]
    satu = lambda x: x[..., None]
    # stoking kait: rusuk menegak dan jaluran kait
    s = p['panel'] == B.RAJUT
    rusuk = np.sin(a[..., 0] * 2 * math.pi / 0.0042) * 0.5 + 0.5
    kait = np.sin(a[..., 1] * 2 * math.pi / 0.0026 + (a[..., 0] * 2 * math.pi / 0.0021)) * 0.5 + 0.5
    isi(s, heks('#2a2d33') * satu(0.72 + 0.35 * rusuk + 0.12 * kait + 0.10 * b1 + 0.10 * b3), 0.95, 0.9 * rusuk + 0.4 * kait + 0.3 * b3, 0.55)
    # pembalut: jalur kain bulu pucat, sedikit berdebu di bawah
    s = p['panel'] == B.BALUT
    debu = np.clip((0.165 - pos[..., 2]) / 0.05, 0, 1)
    isi(s, heks('#a99a75') * satu(0.95 + 0.10 * b1 + 0.07 * b2 + 0.05 * b3) * (1 - satu(debu) * np.array([0.10, 0.18, 0.25])), 0.95, 0.5 * b3 + 0.5 * b2, 0.5, tambah=_tile('denim_fabric_03', p, 0.7, 'nor_gl') * 0.6)
    # kulit lembu: but, tali pinggang, kantung
    s = p['panel'] == B.KULIT_LEMBU
    lembu = _tile('brown_leather', p, 0.33, 'diff') @ LUM
    urat = lembu / max(float(lembu[s].mean()), 1e-3)
    lusuh = np.exp(-(mm / 2.2) ** 2)
    gelap = np.where(satu(ialah('but')), heks('#2c1c13'), heks('#4a2d18'))
    w = gelap * satu(0.55 + 0.45 * urat + 0.13 * b1 + 0.05 * b2)
    w = w * (1 + satu(lusuh) * 0.55)
    tanah = ialah('but') * np.clip((0.075 - pos[..., 2]) / 0.05, 0, 1) * np.clip(0.55 + 0.35 * b2 + 0.3 * b1, 0, 1)
    w = w * (1 - satu(tanah) * 0.55) + heks('#7a4a2c') * satu(tanah) * 0.55      # debu tanah merah pada but
    jahit = _jahitan(p, mm, 3.6, 0.5, 0.0042) * ~ialah('but')
    r = 0.50 + 0.10 * b1 - 0.08 * lusuh + 0.38 * tanah + 0.10 * (1 - np.clip(urat, 0, 1))
    isi(s, w * (1 + satu(jahit) * 0.7), r, 0.8 * jahit + 0.25 * b2, 0.6, tambah=_tile('brown_leather', p, 0.33, 'nor_gl') * 0.9)
    isi(p['panel'] == B.TALI_BUT, heks('#1d1613'), 0.85, 0.5 * b3, 0.6)
    s = p['panel'] == B.TAPAK_BUT
    isi(s, heks('#2b211b') * satu(1 + 0.15 * b1 + 0.08 * b3) + heks('#7a4a2c') * satu(np.clip(0.28 + 0.10 * b2 + 0.10 * b1, 0, 0.5)), 0.92, 0.4 * b2 + 0.4 * b3, 0.6)
    # songkok baldu
    s = p['panel'] == B.BALDU
    isi(s, heks('#17171b') * satu(1.0 + 0.18 * b1 + 0.16 * b3), 0.93, 0.35 * b3, 0.35)
    # logam: kepala tali pinggang dan punat loyang kusam; lencana pucat yang polos
    s = p['panel'] == B.LOGAM
    lencana = ialah('lencana')
    isi(s, np.where(satu(lencana), heks('#c9c6bd'), heks('#8d7644')) * satu(1 + 0.05 * b2 + 0.03 * b3), np.where(lencana, 0.46, 0.45) + 0.06 * b2, 0.15 * b3, 0.3, met=0.85)
    ao = np.load(KERJA / 'lain-ao.npy')
    ao[ialah('lencana')[::2, ::2]] = 1
    siap('lain', p, warna, xy, kasar, logam, ao, heks('#3a352c'))


# ---------- bahan ----------
def bahan(nama, asas, faktor=None, orm=None, normal=None, kasar=0.6, alfa=None, had=0.5):
    """Bahan glTF. asas/orm/normal: fail gambar. alfa: 'BLEND' atau 'MASK'."""
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    P = N['Principled BSDF']

    def gambar(fail, warna):
        t = N.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(str(fail), check_existing=True)
        t.image.colorspace_settings.name = 'sRGB' if warna else 'Non-Color'
        return t
    t = gambar(asas, True)
    keluar = t.outputs['Color']
    if faktor is not None:
        c = N.new('ShaderNodeMix')
        c.data_type, c.blend_type = 'RGBA', 'MULTIPLY'
        c.inputs['Factor'].default_value = 1
        warna = [s for s in c.inputs if s.type == 'RGBA']
        warna[1].default_value = (*faktor, 1)
        L.new(keluar, warna[0])
        keluar = next(s for s in c.outputs if s.type == 'RGBA')
    L.new(keluar, P.inputs['Base Color'])
    P.inputs['Roughness'].default_value = kasar
    if alfa == 'MASK':
        k = N.new('ShaderNodeMath')
        k.operation = 'GREATER_THAN'
        k.inputs[1].default_value = had
        L.new(t.outputs['Alpha'], k.inputs[0])
        L.new(k.outputs[0], P.inputs['Alpha'])
    elif alfa:
        L.new(t.outputs['Alpha'], P.inputs['Alpha'])
    if normal:
        k = N.new('ShaderNodeNormalMap')
        L.new(gambar(normal, False).outputs['Color'], k.inputs['Color'])
        L.new(k.outputs['Normal'], P.inputs['Normal'])
    if orm:
        s = N.new('ShaderNodeSeparateColor')
        L.new(gambar(orm, False).outputs['Color'], s.inputs['Color'])
        L.new(s.outputs['Green'], P.inputs['Roughness'])
        L.new(s.outputs['Blue'], P.inputs['Metallic'])
        kump = bpy.data.node_groups.get('glTF Material Output')
        if kump is None:
            kump = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
            kump.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
            kump.nodes.new('NodeGroupInput')
        g = N.new('ShaderNodeGroup')
        g.node_tree = kump
        L.new(s.outputs['Red'], g.inputs['Occlusion'])
    m.use_backface_culling = False
    return m


def gambar_kecil(sumber, nama, lebar, ubah=None):
    """Salinan kecil gambar CC0 (rambut, mata, kening) dengan warna yang dilaraskan."""
    GAMBAR.mkdir(parents=True, exist_ok=True)
    im = Image.open(sumber).convert('RGBA').resize((lebar, lebar), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32) / 255
    if ubah:
        a = ubah(a.copy())
    keluar = GAMBAR / (nama + '.png')
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(keluar)
    return keluar
