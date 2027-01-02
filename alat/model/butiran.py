"""Butiran seragam: kolar terbuka, poket, tali bahu, tali pinggang, kantung, stoking, pembalut, but, songkok, lencana.

Bentuk mengikut docs/rujukan/bukit-kepong.md. Lencana dan kepala tali pinggang sengaja polos: tiada tulisan atau lambang.
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector

import jala
from badan import TAPAK
from pakaian import LEHER_V, Z_CEKAK, Z_PINGGANG, _halus

# nombor panel untuk tekstur
KAIN, KOLAR, LAPEL, BELAH, POKET, PENUTUP, TALI_BAHU, BUTANG, KELIM = range(9)
KULIT_LEMBU, LOGAM, TAPAK_BUT, RAJUT, BALUT, BALDU, TALI_BUT = range(10, 17)
V_ATAS = Vector((0.050, 0, 1.385))


def halus(x, a, b):
    return float(_halus(x, a, b))


# ---------- baju ----------
def potong_v(b):
    """Buka bahagian hadapan kolar berbentuk V, dengan tepi lurus."""
    # belahan butang dan garis leher ialah kain berlapis yang kaku, jadi lipatan dalam di situ diratakan dahulu
    for _ in range(90):
        jala.lembut(b, 1, 0.6, lambda v: not ((abs(v.co.x) < 0.045 and v.co.y < 0 and v.co.z > 1.05) or (v.co.z > 1.335 and abs(v.co.x) < 0.12)))
    depan = [f for f in b.faces if f.calc_center_median().y < 0 and abs(f.calc_center_median().x) < 0.09 and f.calc_center_median().z > LEHER_V - 0.03]
    geom = list({v for f in depan for v in f.verts}) + list({e for f in depan for e in f.edges}) + depan
    bmesh.ops.bisect_plane(b, geom=geom, plane_co=(0, 0, 0), plane_no=(1, 0, 0), dist=1e-5)
    for s in (1, -1):
        n = Vector((-(V_ATAS.z - LEHER_V) * s, 0, V_ATAS.x)).normalized()
        jala.potong(b, (0, 0, LEHER_V), n, lambda f: f.calc_center_median().x * s > 0 and f.calc_center_median().y < 0 and f.calc_center_median().z > LEHER_V - 0.03 and abs(f.calc_center_median().x) < 0.09)
    jala.terbesar(b)


def garis_leher(o, n=96):
    """Titik di sepanjang tepi leher, bermula di hujung V dan mengelilingi leher dari kiri (+X) ke kanan."""
    b = jala.baca(o)
    mula = min((v for v in b.verts if v.is_boundary and v.co.z > 1.2), key=lambda v: (v.co - Vector((0, v.co.y, LEHER_V))).length)
    kini, sebelum, jalan = mula, None, [mula.co.copy()]
    while len(jalan) < 2000:
        calon = [e.other_vert(kini) for e in kini.link_edges if e.is_boundary and e.other_vert(kini) is not sebelum]
        if sebelum is None:
            calon.sort(key=lambda v: -v.co.x)
        if len(calon) > 1 and sebelum is not None:     # titik cubit: ikut arah yang paling lurus
            arah = (kini.co - sebelum.co).normalized()
            calon.sort(key=lambda v: -(v.co - kini.co).normalized().dot(arah))
        sebelum, kini = kini, calon[0]
        jalan.append(kini.co.copy())
        if kini is mula:
            break
    else:
        raise RuntimeError('garis_leher: tepi leher tidak tertutup')
    b.free()
    p = np.array(jalan)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    s = np.linspace(0, d[-1], n + 1)
    p = np.stack([np.interp(s, d, p[:, k]) for k in range(3)], 1)
    hujung = (s < 0.02) | (s > d[-1] - 0.02)
    for _ in range(6):
        q = p.copy()
        q[1:-1] = 0.5 * p[1:-1] + 0.25 * (p[:-2] + p[2:])
        q[hujung] = p[hujung]
        p = q
    return p, s


class Leher:
    def __init__(self, o, pokok):
        self.p, self.s = garis_leher(o)
        self.p = (self.p + self.p[::-1] * (-1, 1, 1)) / 2       # kolar simetri kiri dan kanan
        for _ in range(14):     # belakang leher licin; hujung V dibiarkan tajam
            q = (self.p[:-2] + self.p[2:]) / 4 + self.p[1:-1] / 2
            w = np.clip((np.minimum(self.s, self.s[-1] - self.s)[1:-1] - 0.10) / 0.05, 0, 1)[:, None]
            self.p[1:-1] = self.p[1:-1] * (1 - w) + q * w
        self.panjang, self.pokok, self.tanda = float(self.s[-1]), pokok, 1
        if self.titik(0.05)[3].x < 0:      # arah luar dipilih sekali; t x n selanjar di sepanjang leher
            self.tanda = -1

    def titik(self, s):
        p = Vector([np.interp(s, self.s, self.p[:, k]) for k in range(3)])
        e = 0.004
        t = (Vector([np.interp(min(s + e, self.panjang), self.s, self.p[:, k]) for k in range(3)]) - Vector([np.interp(max(s - e, 0), self.s, self.p[:, k]) for k in range(3)])).normalized()
        n = self.normal(p)
        luar = t.cross(n).normalized() * self.tanda
        return p, t, n, luar

    def dari_v(self, s):
        return min(s, self.panjang - s)

    def normal(self, p):
        """Normal baju yang dilembutkan di sekitar titik."""
        jum = Vector()
        for d in (Vector((0, 0, 0)), Vector((0.012, 0, 0)), Vector((-0.012, 0, 0)), Vector((0, 0.012, 0)), Vector((0, -0.012, 0)), Vector((0, 0, -0.012))):
            _, n, _, _ = self.pokok.find_nearest(p + d)
            jum += n
        return jum.normalized()

    def atas_baju(self, p, timbul):
        t, n, _, _ = self.pokok.find_nearest(p)
        return t + n * timbul

    def angkat(self, p, timbul):
        t, n, _, _ = self.pokok.find_nearest(p)
        jarak = (p - t).dot(n)
        return p + n * max(0.0, timbul - jarak)


def kolar(L):
    mula, tamat = 0.072, L.panjang - 0.072

    def f(u, v):
        s = mula + (tamat - mula) * u
        p, t, n, luar = L.titik(s)
        k = halus(L.dari_v(s), 0.07, L.panjang / 2 * 0.8)
        tegak = 0.008 + 0.024 * k
        atas = (Vector((0, 0, 1)) - luar * 0.10 * k).normalized() if k > 0 else n
        atas = (n * (1 - k) + atas * k).normalized()
        puncak = p + atas * tegak
        if v < 0.28:
            return p + atas * tegak * (v * 7 / 2) + luar * 0.001
        q = (v - 2 / 7) / (5 / 7)
        lebar = 0.052 + 0.016 * (1 - halus(L.dari_v(s), 0.07, 0.16))
        condong = t * (-1 if s < L.panjang / 2 else 1) * 0.020 * (1 - halus(L.dari_v(s), 0.07, 0.13))   # mata kolar menghala ke bawah
        darat = L.atas_baju(p + luar * lebar + condong, 0.0045)
        c = (puncak + luar * 0.004).lerp(darat, q) + n * 0.006 * math.sin(math.pi * q)
        return L.angkat(c, 0.0045)
    return jala.grid_objek('kolar', f, 44, 7, tamat - mula, 0.085, panel=KOLAR)


def lapel(L, sisi):
    panjang = 0.098

    def f(u, v):
        s = 0.0005 + panjang * u
        p, t, n, luar = L.titik(s if sisi > 0 else L.panjang - s)
        lebar = 0.044 * u ** 0.85 + 0.0006
        naik = 0.006 * (1 - v) ** 2 + 0.0030
        return L.atas_baju(p + luar * lebar * v, naik)
    return jala.grid_objek('lapel', f, 10, 4, panjang, 0.044, panel=LAPEL)


def tampalan(nama, pokok, titik, arah, nu, nv, lu, lv, tebal, panel, tepi=0.0004):
    """Tampalan yang melekat pada baju dan timbul sedikit di tengah."""
    def f(u, v):
        d = min(u, 1 - u, v, 1 - v)
        t = jala.tampal(pokok, titik(u, v), arah, tepi if d <= 0 else tebal)
        if t is None:
            raise ValueError(nama + ': tidak kena baju')
        return t
    # baris tambahan rapat di tepi supaya tampalan nampak tebal
    def rapat(x, n):
        i = round(x * n)
        return 0 if i == 0 else 1 if i == n else 0.02 if i == 1 else 0.98 if i == n - 1 else 0.02 + 0.96 * (i - 1) / (n - 2)
    o = jala.grid_objek(nama, lambda u, v: f(rapat(u, nu), rapat(v, nv)), nu, nv, lu, lv, panel=panel)
    return o


def butang(titik, normal, jejari=0.0058):
    n = Vector(normal).normalized()
    a = n.orthogonal().normalized()
    c = n.cross(a)

    def f(u, v):
        r, z = ((1.0, -0.001), (1.0, 0.0018), (0.82, 0.0026), (0.0001, 0.0018))[round(v * 3)]
        t = 2 * math.pi * u
        return Vector(titik) + (a * math.cos(t) + c * math.sin(t)) * jejari * r + n * z
    return jala.grid_objek('butang', f, 8, 3, 0.03, 0.01, tutup_u=True, panel=BUTANG)


def kelim(o, pilih, dalam=0.018, tebal=0.0028, jauh=0.003):
    """Lipat tepi kain ke dalam supaya nampak tebal."""
    b = jala.baca(o)
    tepi = [e for e in b.edges if e.is_boundary and all(pilih(v.co) for v in e.verts)]
    b.normal_update()
    asal = {v: (v.normal.copy(), sum(((e.other_vert(v).co - v.co) for e in v.link_edges if not e.is_boundary), Vector())) for e in tepi for v in e.verts}
    uv = b.loops.layers.uv.active
    uv_tepi = {}       # UV di tepi dan sedikit ke dalam, supaya lipatan memakai gambar kain yang sama
    if uv:
        for v in asal:
            l = next(l for l in v.link_loops if l.edge.is_boundary or l.link_loop_prev.edge.is_boundary)
            dalam_uv = l.link_loop_prev[uv].uv if l.edge.is_boundary else l.link_loop_next[uv].uv
            d = dalam_uv - l[uv].uv
            uv_tepi[v] = (l[uv].uv.copy(), l[uv].uv + (d.normalized() * dalam if d.length else d))
    induk = {v: v for v in asal}
    panel = b.faces.layers.int.get('panel')

    def lanjut(edges, fungsi, akhir=False):
        r = bmesh.ops.extrude_edge_only(b, edges=edges)['geom']
        baru = [v for v in r if isinstance(v, bmesh.types.BMVert)]
        lama = {}
        for v in baru:
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in fungsi:
                    lama[v] = w
        for v, w in lama.items():
            v.co = w.co + fungsi[w][0]
        for v, w in lama.items():
            induk[v] = induk[w]
        for f in r:
            if isinstance(f, bmesh.types.BMFace):
                if panel:
                    f[panel] = KELIM
                for l in f.loops if uv else ():
                    l[uv].uv = uv_tepi[induk[l.vert]][1 if akhir and l.vert in lama else 0]
        return [e for e in r if isinstance(e, bmesh.types.BMEdge) and all(v in lama for v in e.verts)], {v: fungsi[w][1:] for v, w in lama.items()}
    f1 = {}
    for v, (n, arah) in asal.items():
        arah = arah.normalized() if arah.length > 0 else Vector((0, 0, 1))
        f1[v] = (-n * tebal, -n * jauh + arah * dalam)
    e, f2 = lanjut(tepi, f1)
    lanjut(e, f2, True)
    b.to_mesh(o.data)
    b.free()


def kelas_baju(f):
    n, c = f.normal, f.calc_center_median()
    if abs(c.x) > 0.19 and c.z > 0.98:
        s = 1 if c.x > 0 else -1
        return (2 if n.y < 0 else 3) + (10 if s > 0 else 20)
    return 0 if n.y < 0 else 1


def luar_badan(b, pokok, pilih, jarak):
    """Tolak kain supaya sekurang-kurangnya sejauh ini di luar badan."""
    for v in b.verts:
        if pilih(v.co):
            t, n, _, _ = pokok.find_nearest(v.co)
            d = (v.co - t).dot(n)
            if d < jarak:
                v.co += n * (jarak - d)


def baju(rendah, tinggi, seluar, badan, tali_bahu=True, nisbah=0.80):
    """Lengkapkan baju pada jala rendah dan jala tinggi (jala tinggi hanya untuk membakar lipatan)."""
    pinggang, kulit = jala.bvh(seluar), jala.bvh(badan)
    for o in (rendah, tinggi):
        b = jala.baca(o)
        potong_v(b)
        for _ in range(3):
            luar_badan(b, kulit, lambda c: abs(c.x) > 0.17, 0.007)
            jala.lembut(b, 2, 0.4, lambda v: abs(v.co.x) < 0.17 or v.is_boundary)
        luar_badan(b, kulit, lambda c: abs(c.x) > 0.17, 0.006)
        luar_badan(b, kulit, lambda c: abs(c.x) <= 0.17 and c.z > 1.04, 0.004)
        jala.potong(b, (0, 0, 0.972), (0, 0, -1))
        # kain di bawah cekak masuk ke dalam seluar; yang menggelembung di luar terletak di atas tali pinggang
        for v in b.verts:
            if v.co.z < Z_CEKAK + 0.004 and abs(v.co.x) < 0.24:     # bukan hujung lengan panjang
                t, n, _, _ = pinggang.find_nearest(v.co)
                jarak = (v.co - t).dot(n)
                if jarak > -0.002:
                    if jarak > 0.010 and v.co.z > 1.012:
                        v.co.z = Z_CEKAK + 0.004
                    else:
                        v.co = t - n * 0.002
        jala.lembut(b, 2, 0.35, lambda v: v.co.z > 1.06 or v.is_boundary)
        b.to_mesh(o.data)
        b.free()
        jala.tanda_panel(o, KAIN)
    pokok = jala.bvh(rendah)
    L = Leher(rendah, pokok)
    bah = [kolar(L), lapel(L, 1), lapel(L, -1)]
    depan = Vector((0, 1, 0))
    bah.append(tampalan('belah', pokok, lambda u, v: (-0.017 + 0.034 * u, -1, 1.036 + (LEHER_V - 0.004 - 1.036) * v), depan, 4, 18, 0.034, 0.262, 0.0030, BELAH))
    letak = [(0.004, z) for z in (1.290, 1.225, 1.160, 1.095)]
    for s in (1, -1):
        c = 0.084 * s
        bah.append(tampalan('poket', pokok, lambda u, v: (c - 0.054 + 0.108 * u, -1, 1.118 + 0.112 * v), depan, 8, 8, 0.108, 0.112, 0.0042, POKET))
        bah.append(tampalan('penutup', pokok, lambda u, v: (c - 0.057 + 0.114 * u, -1, 1.246 - (0.040 + 0.014 * (1 - abs(2 * u - 1))) * (1 - v)), depan, 10, 5, 0.114, 0.054, 0.0072, PENUTUP))
        letak.append((c, 1.203))
        if not tali_bahu:
            continue
        # tali bahu: dari jahitan lengan ke arah leher
        bah.append(tampalan('tali_bahu', pokok, lambda u, v: ((0.176 - 0.074 * u - 0.010 * u ** 6 * (1 - abs(2 * v - 1))) * s, 0.002 + (v - 0.5) * 0.040 * (1 - 0.12 * u), 2), Vector((0, 0, -1)), 8, 4, 0.085, 0.04, 0.0042, TALI_BAHU))
        t = jala.tampal(pokok, (0.106 * s, 0.002, 2), (0, 0, -1), 0.0045)
        _, n, _, _ = pokok.find_nearest(t)
        bah.append(butang(t, n))
    semua = jala.bvh(rendah, *bah)
    for x, z in letak:
        t = jala.tampal(semua, (x, -1, z), depan, 0.0006)
        _, n, _, _ = pokok.find_nearest(t)
        bah.append(butang(t, n))
    m = rendah.modifiers.new('ringkas', 'DECIMATE')
    m.ratio = nisbah
    bpy.context.view_layer.objects.active = rendah
    bpy.ops.object.modifier_apply(modifier=m.name)
    for o in (rendah, tinggi):
        jala.uv_buka(o, kelas_baju)
        kelim(o, lambda c: abs(c.x) > 0.2 and c.z > 1.00)
    return bah


# ---------- seluar ----------
def kelas_seluar(f):
    c = f.calc_center_median()
    return (0 if f.normal.y < 0 else 1) + (2 if c.x > 0 else 0)


def seluar(rendah, tinggi):
    a, c = Vector((0.104, 0.012, 0.853 + TAPAK)), Vector((0.145, -0.021, 0.473 + TAPAK))
    for o in (rendah, tinggi):
        for v in o.data.vertices:   # lipatan seterika di hadapan dan belakang setiap kaki
            s = 1 if v.co.x > 0 else -1
            p = a.lerp(c, (a.z - v.co.z) / (a.z - c.z))
            d = Vector((v.co.x - p.x * s, v.co.y - p.y, 0))
            if d.length > 0.02 and v.co.z < 0.93:
                sudut = abs(d.x) / d.length
                v.co += d.normalized() * 0.0055 * math.exp(-(sudut * d.length / 0.007) ** 2) * halus(0.93 - v.co.z, 0, 0.12)
        jala.tanda_panel(o, KAIN)
        jala.uv_buka(o, kelas_seluar)
        kelim(o, lambda q: q.z < 0.60, 0.024, 0.0036, 0.009)
    pokok = jala.bvh(rendah)
    bah = [tampalan('belah_seluar', pokok, lambda u, v: (-0.004 + 0.034 * u, -1, 0.842 + (Z_CEKAK - 0.006 - 0.842) * v), Vector((0, 1, 0)), 5, 12, 0.034, 0.19, 0.0022, BELAH)]
    return bah


# ---------- tali pinggang dan kantung ----------
class Lilitan:
    """Jejari pinggang seluar pada setiap arah, dilicinkan seperti kulit yang tegang."""

    def __init__(self, o, z, separuh=0.026, n=72):
        p = np.array([v.co for v in o.data.vertices])
        p = p[abs(p[:, 2] - z) < separuh]
        self.cy = (p[:, 1].max() + p[:, 1].min()) / 2
        sudut, r = np.arctan2(p[:, 0], -(p[:, 1] - self.cy)), np.hypot(p[:, 0], p[:, 1] - self.cy)
        self.n, self.z = n, z
        def terjauh(i):
            beza = np.abs((sudut - 2 * math.pi * i / n + math.pi) % (2 * math.pi) - math.pi)
            return r[beza < max(0.10, beza.min() + 0.02)].max()     # jala kasar mungkin tiada bucu betul-betul di arah ini
        self.r = np.array([terjauh(i) for i in range(n)])
        for _ in range(5):
            self.r = np.maximum(self.r, (np.roll(self.r, 1) + np.roll(self.r, -1)) / 2)
        for _ in range(3):
            self.r = 0.5 * self.r + 0.25 * (np.roll(self.r, 1) + np.roll(self.r, -1))

    def titik(self, a, tambah=0.0, z=0.0):
        i = (a / (2 * math.pi) * self.n) % self.n
        k = int(i)
        r = self.r[k] * (1 - i + k) + self.r[(k + 1) % self.n] * (i - k) + tambah
        return Vector((math.sin(a) * r, self.cy - math.cos(a) * r, self.z + z))

    def panjang(self):
        return sum((self.titik(2 * math.pi * i / 72) - self.titik(2 * math.pi * (i + 1) / 72)).length for i in range(72))


def tali_pinggang(W):
    L, h = W.panjang(), 0.025
    profil = [(-h + 0.001, 0.000), (-h, 0.0030), (-h + 0.0015, 0.0045), (0, 0.0048), (h - 0.0015, 0.0045), (h, 0.0030), (h - 0.001, 0.000)]
    tali = jala.grid_objek('tali_pinggang', lambda u, v: W.titik(2 * math.pi * u, profil[round(v * 6)][1], profil[round(v * 6)][0]), 48, 6, L, 0.058, True, KULIT_LEMBU)
    bah = [tali]
    # kepala tali pinggang: bingkai segi empat polos dengan satu lidah
    def bar(x0, x1, z0, z1, tinggi, panel=LOGAM):
        def f(u, v):
            tepi = u in (0, 1) or v in (0, 1)
            x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * v
            return W.titik(x / 0.13, 0.0052 + (0.0 if tepi else tinggi), z)
        return jala.grid_objek('kepala', lambda u, v: f(0 if u < .1 else 1 if u > .9 else 0.12 if u < .4 else 0.88, 0 if v < .1 else 1 if v > .9 else 0.12 if v < .4 else 0.88), 3, 3, abs(x1 - x0), abs(z1 - z0), panel=panel)
    w, t = 0.031, 0.0065
    bah += [bar(-w, -w + t, -0.031, 0.031, 0.0034), bar(w - t, w, -0.031, 0.031, 0.0034), bar(-w, w, 0.031 - t, 0.031, 0.0036), bar(-w, w, -0.031, -0.031 + t, 0.0036), bar(-w + 0.002, w, -0.0022, 0.0022, 0.0052)]
    # gelung seluar dan gelung kulit
    bah.append(bar(0.046, 0.058, -0.028, 0.028, 0.0028, KULIT_LEMBU))
    return bah


def kantung(W, sudut):
    """Kantung peluru kulit yang polos."""
    pusat = W.titik(sudut, 0.004)
    arah = Vector((math.sin(sudut), -math.cos(sudut), 0))
    sisi = Vector((math.cos(sudut), math.sin(sudut), 0))
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * 0.094, v.co.y * 0.042, v.co.z * 0.100))
        if v.co.z < 0:
            v.co.x *= 0.94
    bmesh.ops.bevel(b, geom=list(b.edges), offset=0.0085, segments=3, profile=0.6, affect='EDGES')
    kotak = jala.objek('kantung', b)
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * 0.100, v.co.y * 0.047, v.co.z * 0.050 + 0.0285))
    bmesh.ops.bevel(b, geom=list(b.edges), offset=0.0080, segments=2, profile=0.6, affect='EDGES')
    b.faces.ensure_lookup_table()
    tutup = jala.objek('kantung_tutup', b)
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * 0.018, 0.0245 + v.co.y * 0.0035, v.co.z * 0.040 - 0.006))
    bmesh.ops.bevel(b, geom=list(b.edges), offset=0.0012, segments=1, affect='EDGES')
    lidah = jala.objek('kantung_lidah', b)
    keluar = []
    for o in (kotak, tutup, lidah):
        for v in o.data.vertices:
            c = v.co.copy()
            # melengkung sedikit mengikut badan
            v.co = pusat + sisi * c.x + arah * (c.y + 0.021 - 6.0 * c.x * c.x * 0.5) + Vector((0, 0, c.z - 0.030))
        jala.tanda_panel(o, KULIT_LEMBU)
        jala.uv_buka(o, lambda f: tuple(round(x) for x in f.normal) if max(abs(x) for x in f.normal) > 0.8 else 'tepi')
        keluar.append(o)
    keluar.append(butang(pusat + arah * 0.0475 + Vector((0, 0, -0.047)), arah, 0.0045))
    jala.tanda_panel(keluar[-1], LOGAM)
    return keluar


# ---------- kaki ----------
def _betis(s, z):
    a, c = Vector((0.145 * s, -0.021, 0.473 + TAPAK)), Vector((0.184 * s, -0.009, 0.067 + TAPAK))
    return a.lerp(c, (a.z - z) / (a.z - c.z))


def selongsong(nama, pokok, s, profil, nu, panel, tambah=lambda a, z: 0.0, ulang=1):
    """Tiub mengikut bentuk betis. profil: senarai (z, jarak dari kulit) dari atas ke bawah."""
    z = np.interp(np.linspace(0, len(profil) - 1, (len(profil) - 1) * ulang + 1), range(len(profil)), [p[0] for p in profil])
    d = np.interp(np.linspace(0, len(profil) - 1, (len(profil) - 1) * ulang + 1), range(len(profil)), [p[1] for p in profil])
    nv = len(z) - 1

    def f(u, v):
        j = round(v * nv)
        a = 2 * math.pi * u + math.pi / 2
        c = _betis(s, z[j])
        arah = Vector((math.cos(a), math.sin(a), 0))
        kena, _, _, _ = pokok.ray_cast(c + arah * 0.10, -arah)      # permukaan paling luar
        return kena + arah * (d[j] + tambah(u, z[j]))
    return jala.grid_objek(nama, f, nu, nv, 0.30, abs(z[0] - z[-1]) + 0.03, True, panel)


def stoking(pokok, s):
    p = [(0.424, 0.0030), (0.434, 0.0038), (0.4370, 0.0055), (0.434, 0.0072), (0.424, 0.0078), (0.408, 0.0076), (0.394, 0.0074), (0.386, 0.0068), (0.3835, 0.0055), (0.384, 0.0042)]
    p += [(z, 0.0040) for z in np.linspace(0.366, 0.170, 8)]
    return selongsong('stoking', pokok, s, p, 22, RAJUT)


def pembalut(pokok, s, halus_=1, atas=0.216, bawah=0.112, langkah=0.021, tebal=(0.0080, 0.0065)):
    """Pembalut kaki pendek: jalur kain dililit, setiap lilitan bertindih di atas lilitan sebelumnya."""
    n = round((atas - bawah) / 0.0069) * halus_
    p = [(atas - 0.002, 0.0045)] + [(z, tebal[0] + tebal[1] * halus(0.165 - z, 0, 0.045)) for z in np.linspace(atas, bawah, n)] + [(bawah + 0.001, 0.0090)]      # lilitan bawah menutup leher but

    def lilit(u, z):
        k = ((z - bawah) / langkah + u * s) % 1
        return 0.0026 * (1 - k)
    return selongsong('pembalut', pokok, s, p, 22 * halus_, BALUT, lilit)


def but(badan, s, tinggi=0.150, kulit=KULIT_LEMBU, tapak_=TAPAK_BUT, nisbah=0.45, tumit=0.011):
    b = jala.kumpulan(badan, 'helper-tights')
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > 0.30 or v.co.x * s < 0], context='VERTS')
    jala.potong(b, (0, 0, tinggi), (0, 0, 1))
    jala.terbesar(b)
    b.normal_update()
    jala.lembut(b, 5, 0.5)
    b.normal_update()
    for v in b.verts:
        v.co += v.normal * (0.0085 - 0.0035 * halus(v.co.z, tinggi - 0.05, tinggi - 0.01))
    depan = min(v.co.y for v in b.verts)
    for v in b.verts:
        k = halus(depan + 0.10 - v.co.y, 0, 0.09)
        if v.co.z > TAPAK + 0.02:      # muncung but tinggi dan bulat
            v.co.z += 0.013 * k
        v.co.y -= 0.007 * k
        v.co.z = max(v.co.z, TAPAK - 0.001)
    jala.lembut(b, 3, 0.5, lambda v: v.co.z < TAPAK + 0.001)
    kaki = jala.kumpulan(badan, 'helper-tights')
    kaki = jala.objek('kaki', kaki)
    kulit_kaki = jala.bvh(kaki)
    bpy.data.objects.remove(kaki)
    for v in b.verts:             # kulit but sekurang-kurangnya 5 mm di luar kaki, termasuk tumit
        t, n, _, _ = kulit_kaki.find_nearest(v.co)
        jarak = (v.co - t).dot(n)
        if jarak < 0.005:
            v.co += n * (0.005 - jarak)
    jala.lembut(b, 1, 0.4, lambda v: v.co.z < TAPAK + 0.001)
    jala.subbahagi(b, 1, 0.6)
    for v in b.verts:
        v.co.z = max(v.co.z, TAPAK - 0.001)
    atas = jala.objek('but', b)
    m = atas.modifiers.new('ringkas', 'DECIMATE')
    m.ratio = nisbah
    bpy.context.view_layer.objects.active = atas
    bpy.ops.object.modifier_apply(modifier=m.name)
    jala.tanda_panel(atas, kulit)
    jala.uv_buka(atas, lambda f: 'bawah' if f.normal.z < -0.7 else 'luar' if f.normal.x > 0 else 'dalam')
    # tali kasut: lima jalur menyilang di atas kura kaki
    pokok = jala.bvh(atas)
    tali = []
    cx = 0.184 * s
    for i in range(5):
        y0, z0 = depan + 0.098 + 0.0135 * i, 0.40
        def f(u, v, y0=y0, serong=0.004 * (-1) ** i):
            x = cx + (u - 0.5) * 0.034 + 0.004 * s
            t, n, _, _ = pokok.ray_cast(Vector((x, y0 + (u - 0.5) * 2 * serong + (v - 0.5) * 0.0045, z0)), Vector((0, 0, -1)))
            return t + n * (0.0024 if abs(v - 0.5) < 0.2 and 0.05 < u < 0.95 else 0.0002)
        tali.append(jala.grid_objek('tali_but', f, 6, 2, 0.034, 0.005, panel=TALI_BUT))
    # tapak
    p = [(v.co.x, v.co.y) for v in atas.data.vertices if v.co.z < TAPAK + 0.022]
    p = sorted(set((round(x, 5), round(y, 5)) for x, y in p))
    silang = lambda o, a, d: (a[0] - o[0]) * (d[1] - o[1]) - (a[1] - o[1]) * (d[0] - o[0])
    hull = []
    for urut in (p, p[::-1]):
        h = []
        for q in urut:
            while len(h) > 1 and silang(h[-2], h[-1], q) <= 0:
                h.pop()
            h.append(q)
        hull += h[:-1]
    h = np.array(hull + hull[:1])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]
    t = np.linspace(0, d[-1], 45)[:-1]
    h = np.stack([np.interp(t, d, h[:, k]) for k in (0, 1)], 1)
    c = h.mean(0)
    y0, y1 = h[:, 1].min(), h[:, 1].max()   # hujung jari, tumit
    gelung = []
    for z_, luar in ((TAPAK + 0.0035, 0.0008), (TAPAK + 0.0030, 0.0048), (TAPAK - 0.0050, 0.0052), (None, 0.0040), (None, -0.004)):
        g = []
        for x, y in h:
            k = (y - y0) / (y1 - y0)
            v = np.array([x, y]) - c
            pinggang = 1 - 0.07 * math.exp(-((k - 0.58) / 0.12) ** 2)
            q = c + np.array([v[0] * pinggang, v[1]]) + v / np.linalg.norm(v) * luar
            if z_ is None:
                z = tumit * halus(k, 0.42, 0.50) * (1 - (1 if k > 0.66 else 0)) + 0.007 * halus(0.16 - k, 0, 0.16)
            else:
                z = z_
            g.append(Vector((q[0], q[1], z)))
        gelung.append(g)
    n = len(h)
    bucu = [v for g in gelung for v in g] + [Vector((c[0], y0 + 0.02 * (y1 - y0), 0.004))]
    muka = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(4) for j in range(n)]
    muka.append(tuple(4 * n + j for j in range(n))[::-1])
    tapak = jala.objek('tapak', (bucu[:-1], muka))
    b = jala.baca(tapak)
    bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    b.to_mesh(tapak.data)
    b.free()
    jala.tanda_panel(tapak, tapak_)
    jala.uv_buka(tapak, lambda f: 'bawah' if f.normal.z < -0.7 else 'sisi')
    return [atas, tapak] + tali


# ---------- kepala ----------
class Songkok:
    tinggi, bawah_depan, bawah_belakang = 0.096, 1.606, 1.588

    def __init__(self, kepala):
        p = np.array([v.co for o in kepala for v in o.data.vertices])
        q = p[(p[:, 2] > 1.598) & (p[:, 2] < 1.622)]
        self.ax = abs(q[:, 0]).max() + 0.004
        self.y0, self.y1 = q[:, 1].min() - 0.004, q[:, 1].max() + 0.004
        self.ay, self.cy = (self.y1 - self.y0) / 2, (self.y0 + self.y1) / 2

    def bawah(self, y):
        return self.bawah_depan + (self.bawah_belakang - self.bawah_depan) * (y - self.y0) / (self.y1 - self.y0)

    def titik(self, a, r, h):
        """a: 0 = depan. r: pecahan jejari. h: 0 di tepi bawah, 1 di atas."""
        cx, cy = math.sin(a), -math.cos(a)
        k = (abs(cx) ** 2.3 + abs(cy) ** 2.3) ** (-1 / 2.3)
        x = cx * k * self.ax * r * (1 - 0.050 * max(h, 0))      # sisi menirus ke atas
        y = self.cy + cy * k * self.ay * r
        return Vector((x, y, self.bawah(self.cy + cy * k * self.ay) + self.tinggi * h))

    def jala(self):
        profil = [(0.955, 0.10), (0.985, 0.0), (1.0, 0.004), (1.0, 0.02), (0.995, 0.25), (0.985, 0.5), (0.975, 0.75), (0.965, 0.96), (0.958, 0.99), (0.945, 1.0), (0.80, 0.985), (0.50, 0.965), (0.20, 0.955), (0.002, 0.955)]
        n = len(profil) - 1

        def f(u, v):
            r, h = profil[round(v * n)]
            c = self.titik(2 * math.pi * u, r, h)
            if r < 0.95 and h > 0.9:    # lipatan memanjang di atas
                c.z -= 0.004 * math.exp(-(c.x / 0.010) ** 2) * (1 - r ** 4)
            return c
        o = jala.grid_objek('songkok', f, 40, n, 0.56, 0.20, True, BALDU)
        return o

    def lencana(self):
        """Bujur logam pucat yang polos, 35 mm."""
        pusat = self.titik(0, 0.99, 0.46)
        def f(u, v):
            r, d = ((1.0, -0.002), (1.0, 0.0022), (0.93, 0.0032), (0.86, 0.0024), (0.5, 0.0046), (0.001, 0.0052))[round(v * 5)]
            a = 2 * math.pi * u
            x, z = 0.0140 * r * math.cos(a), 0.0175 * r * math.sin(a)
            lengkung = (x ** 2) * 6.0
            return Vector((pusat.x + x, pusat.y - 0.0015 - d + lengkung, pusat.z + z))
        return jala.grid_objek('lencana', f, 24, 5, 0.09, 0.02, True, LOGAM)


def pangkas_rambut(o, songkok, kepala):
    """Rambut pendek: garis lurus di tengkuk dan pelipis. Yang berada di dalam songkok dipisahkan menjadi `rambut_atas`."""
    b = jala.baca(o)
    jala.potong(b, (0, 0, 1.522), (0, 0, -1), lambda f: f.calc_center_median().y > 0.0)
    jala.potong(b, (0, 0, 1.548), (0, 0, -1), lambda f: f.calc_center_median().y <= 0.0)
    dalam = lambda c: c.z > songkok.bawah(c.y) + 0.016
    terjulur = lambda c: c.z < 1.575 and kepala.find_nearest(c)[3] > 0.018
    bmesh.ops.delete(b, geom=[f for f in b.faces if any(terjulur(v.co) for v in f.verts)], context='FACES')
    atas = b.copy()
    for x, simpan_dalam in ((b, False), (atas, True)):
        bmesh.ops.delete(x, geom=[f for f in x.faces if all(dalam(v.co) for v in f.verts) != simpan_dalam], context='FACES')
    p = o.copy()
    p.name, p.data = 'rambut_atas', o.data.copy()
    o.users_collection[0].objects.link(p)
    for x, y in ((b, o), (atas, p)):
        x.to_mesh(y.data)
        x.free()


def kulit_kepala(rambut, kulit, songkok, uv):
    """Kulit kepala gelap di bawah `rambut_atas`, supaya celah antara kad rambut tidak lut. uv: titik legap pada tekstur rambut."""
    dekat = jala.bvh(rambut)
    b = jala.baca(kulit)
    simpan = lambda c: c.z > songkok.bawah(c.y) + 0.004 and dekat.find_nearest(c)[3] < 0.014
    bmesh.ops.delete(b, geom=[f for f in b.faces if not all(simpan(v.co) for v in f.verts)], context='FACES')
    b.normal_update()
    for v in b.verts:
        v.co += v.normal * 0.0008
    for lapis in list(b.loops.layers.uv):
        b.loops.layers.uv.remove(lapis)
    lapis = b.loops.layers.uv.new(rambut.data.uv_layers.active.name)
    for f in b.faces:
        for l in f.loops:
            l[lapis].uv = uv
    return jala.objek('kulit_kepala', b)
