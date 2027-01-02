"""Pakaian orang kampung, keluarga dan penyerang: kemeja, baju Melayu, baju kurung, kebaya, sarung, gaun, seluar, topi dan kelengkapan.

Semua ukuran diambil daripada rangka badan masing-masing (Ukuran), jadi fungsi yang sama dipakai untuk lelaki, wanita dan kanak-kanak.
Setiap fungsi memulangkan (jala tinggi, jala rendah): jala tinggi hanya untuk membakar lipatan kain. Bentuk mengikut docs/rujukan/bukit-kepong.md.
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy import ndimage
from scipy.spatial import ConvexHull

import butiran as B
import jala
from pakaian import _bising, _halus

LAPIK, BULU, KANVAS, GETAH, BINTANG, TALI_KAIN, PANGKAT = range(17, 24)      # panel tambahan selepas butiran.py
TAU = 2 * math.pi


def halus(x, a, b):
    return float(_halus(x, a, b))


class Ukuran:
    """Titik sendi satu badan. k: skala berbanding badan konstabel."""

    def __init__(self, rangka):
        t = {b.name: b.head_local.copy() for b in rangka.data.bones}
        self.t = t
        self.bahu, self.siku, self.tangan = t['upperarm_l'], t['lowerarm_l'], t['hand_l']
        self.pinggul, self.lutut, self.kaki, self.leher = t['thigh_l'], t['calf_l'], t['foot_l'], t['neck_01']
        self.pinggang = t['spine_01'].z * 0.44 + t['spine_02'].z * 0.56
        self.k = self.leher.z / 1.412

    def lengan(self, pecahan, s=1):
        """Titik dan arah pada paksi lengan. pecahan: 0 bahu, 1 siku, 2 pergelangan."""
        a, b = (self.bahu, self.siku) if pecahan <= 1 else (self.siku, self.tangan)
        p, d = a.lerp(b, pecahan if pecahan <= 1 else pecahan - 1), (b - a).normalized()
        return Vector((p.x * s, p.y, p.z)), Vector((d.x * s, d.y, d.z))

    def paksi_kaki(self, z):
        """Titik pada paksi kaki kiri di ketinggian z."""
        a, b = (self.pinggul, self.lutut) if z > self.lutut.z else (self.lutut, self.kaki)
        return a.lerp(b, (a.z - z) / (a.z - b.z))


# ---------- gaya badan semasa kain mendap ----------
def hala(rangka, tulang, anak, arah, bingkai):
    """Putar satu tulang supaya anaknya berada pada `arah` (ruang dunia), dengan mengambil kira putaran induknya."""
    bpy.context.view_layer.update()
    p = rangka.pose.bones[tulang]
    r = (p.parent.matrix @ p.parent.bone.matrix_local.inverted()).to_3x3()
    rehat = p.bone.matrix_local.to_3x3()
    asal = rangka.data.bones[anak].head_local - p.bone.head_local
    putar = asal.rotation_difference(r.inverted() @ Vector(arah))
    p.rotation_mode = 'QUATERNION'
    p.rotation_quaternion = (rehat.inverted() @ putar.to_matrix() @ rehat).to_quaternion()
    p.keyframe_insert('rotation_quaternion', frame=bingkai)


def rapat_kaki(rangka, uk, jarak=0.085):
    """Kaki berdiri biasa, bukan terkangkang seperti kedudukan asal model. Sama pada semua bingkai."""
    for n, s in (('_l', 1), ('_r', -1)):
        x = jarak * uk.k
        hala(rangka, 'thigh' + n, 'calf' + n, (x * 1.02 - uk.pinggul.x, -0.012, uk.lutut.z - uk.pinggul.z) if s > 0 else (uk.pinggul.x - x * 1.02, -0.012, uk.lutut.z - uk.pinggul.z), 1)
        hala(rangka, 'calf' + n, 'foot' + n, (0, 0.014, -1), 1)
        hala(rangka, 'foot' + n, 'ball' + n, rangka.data.bones['ball' + n].head_local - rangka.data.bones['foot' + n].head_local, 1)


def turun_lengan(rangka, bingkai, luar=0.24, depan=-0.12):
    for n, s in (('_l', 1), ('_r', -1)):
        for t, a in (('upperarm', 'lowerarm'), ('lowerarm', 'hand')):
            p = rangka.pose.bones[t + n]
            p.rotation_mode = 'QUATERNION'
            p.rotation_quaternion = (1, 0, 0, 0)
            p.keyframe_insert('rotation_quaternion', frame=1)
        bpy.context.scene.frame_set(1)
        hala(rangka, 'upperarm' + n, 'lowerarm' + n, (luar * s, depan, -0.95), bingkai)
        hala(rangka, 'lowerarm' + n, 'hand' + n, (0.10 * s, -0.42, -0.90), bingkai)
    bpy.context.scene.frame_set(1)


def tegak(rangka):
    """Kembali ke kedudukan asal model."""
    rangka.animation_data_clear()
    for p in rangka.pose.bones:
        p.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()


def salin_pose(langgar):
    """Salinan permukaan bantu dalam gaya semasa, dengan berat tulang yang sama."""
    bpy.context.view_layer.update()
    e = langgar.evaluated_get(bpy.context.evaluated_depsgraph_get())
    a = np.empty(len(e.data.vertices) * 3)
    e.data.vertices.foreach_get('co', a)
    o = langgar.copy()
    o.data = langgar.data.copy()
    o.modifiers.clear()
    bpy.context.scene.collection.objects.link(o)
    o.name = 'pose'
    o.data.vertices.foreach_set('co', a)
    o.data.update()
    return o


class Keratan:
    """Jejari selubung cembung badan (kedua-dua kaki sekali) pada setiap ketinggian dan arah. Sudut 0 = depan (-Y), positif ke kiri watak (+X)."""

    def __init__(self, o, uk, z0, z1, had_x, n=120):
        p = np.array([v.co for x in o for v in x.data.vertices])
        p = p[abs(p[:, 0]) < had_x]
        self.cy, self.n = uk.pinggul.y + 0.004, n
        self.z = np.arange(z0, z1 + 0.01, 0.01)
        a = np.arange(n) * TAU / n
        d = np.stack([np.sin(a), -np.cos(a)], 1)
        self.r = np.zeros((len(self.z), n))
        for i, z in enumerate(self.z):
            jarak = abs(p[:, 2] - z)
            q = p[jarak <= max(0.016 * uk.k, np.sort(jarak)[24])][:, :2] - (0, self.cy)     # jala kasar: sekurang-kurangnya 24 titik
            h = ConvexHull(q).equations
            t = d @ h[:, :2].T
            with np.errstate(divide='ignore'):
                self.r[i] = np.where(t > 1e-6, -h[:, 2] / np.where(t > 1e-6, t, 1), np.inf).min(1)
        self.r = ndimage.gaussian_filter(self.r, (2.0, 2.0), mode=('nearest', 'wrap'))

    def __call__(self, a, z):
        i, j = np.clip((z - self.z[0]) / 0.01, 0, len(self.z) - 1.001), (a / TAU * self.n) % self.n
        i0, j0 = int(i), int(j) % self.n
        fi, fj, j1 = i - i0, j - int(j), (j0 + 1) % self.n
        r = self.r
        return float((r[i0, j0] * (1 - fj) + r[i0, j1] * fj) * (1 - fi) + (r[i0 + 1, j0] * (1 - fj) + r[i0 + 1, j1] * fj) * fi)

    def titik(self, a, z, tambah):
        r = self(a, z) + tambah
        return Vector((math.sin(a) * r, self.cy - math.cos(a) * r, z))


def berat_kaki(uk, p):
    """Berat tulang untuk kain yang meliputi kedua-dua kaki. p: titik dalam gaya berdiri. Bahagian depan di bawah lutut tergantung dari paha."""
    k = uk.k
    kiri = halus(p[0], -0.075 * k, 0.075 * k)
    g = halus(p[2], uk.pinggul.z - 0.17 * k, uk.pinggul.z + 0.03 * k)
    b = halus(uk.lutut.z + 0.08 * k - p[2], 0, 0.18 * k) * (0.45 + 0.55 * halus(p[1] - uk.lutut.y, -0.05 * k, 0.06 * k))
    return {'pelvis': g, 'thigh_l': (1 - g) * (1 - b) * kiri, 'thigh_r': (1 - g) * (1 - b) * (1 - kiri), 'calf_l': (1 - g) * b * kiri, 'calf_r': (1 - g) * b * (1 - kiri)}


def baca_berat(o):
    nama = {g.index: g.name for g in o.vertex_groups}
    return [{nama[e.group]: e.weight for e in v.groups} for v in o.data.vertices]


def turunkan(tinggi, rendah_b, nama):
    """Jala rendah mengambil kedudukan akhir bucu yang sama nombor pada jala tinggi."""
    for i, v in enumerate(rendah_b.verts):
        v.co = tinggi.data.vertices[i].co
    return tinggi, jala.objek(nama, rendah_b)


# ---------- badan baju ----------
def luar_lapis(b, dalam, jarak):
    """Tolak kain b supaya sekurang-kurangnya `jarak` di luar pakaian di bawahnya."""
    pokok = jala.bvh(dalam)
    for _ in range(3):
        for v in b.verts:
            t, n, _, d = pokok.find_nearest(v.co)
            if t is None or d > 0.08 or n.z > 0.9 or n.z < -0.9:
                continue
            if v.is_boundary and v.co.z > max(q.co.z for q in dalam.data.vertices) - 0.01:
                continue
            s = (v.co - t).dot(n)
            if s < jarak:
                v.co += n * (jarak - s)
        jala.lembut(b, 1, 0.25, lambda v: v.is_boundary)


def luar_badan(b, pokok, jarak):
    """Melicinkan kain mengecilkan tiub lengan sehingga masuk ke dalam lengan; tolak semula ke luar kulit sebelum simulasi."""
    for i in range(4):
        for v in b.verts:
            t, n, _, d = pokok.find_nearest(v.co)
            s = (v.co - t).dot(n)
            if d < 0.05 and s < jarak[v.index]:
                v.co += n * (jarak[v.index] - s)
        if i < 3:
            jala.lembut(b, 1, 0.3, lambda v: v.is_boundary)


def ratakan_kelim(o, z, had):
    """Kelim seluar yang dijahit lurus: tepi bawah pada satu ketinggian, kain di atasnya menyusul."""
    b = jala.baca(o)
    for s in (1, -1):
        tepi = [v for v in b.verts if v.is_boundary and v.co.x * s > 0 and v.co.z < z + had]
        if not tepi:
            continue
        rata = float(np.median([v.co.z for v in tepi]))
        beza = [(v.co.xy.copy(), rata - v.co.z) for v in tepi]
        for v in b.verts:
            t = 1 - halus(v.co.z, rata + 0.01, rata + had)
            if v.co.x * s > 0 and t > 0:
                w = [(math.exp(-((v.co.xy - p).length / 0.02) ** 2), d) for p, d in beza]
                v.co.z += t * sum(a * d for a, d in w) / (sum(a for a, _ in w) + 1e-9)
        for v in tepi:
            v.co.z = rata
        # besar kelim mengikut kaki seluar 4-7 cm di atasnya; melicinkan sahaja akan mengecilkannya seperti seluar bergetah
        jejari = lambda c: np.linalg.norm(c[:, :2] - c[:, :2].mean(0), axis=1).mean()
        atas = np.array([v.co for v in b.verts if v.co.x * s > 0 and rata + 0.04 < v.co.z < rata + 0.07])
        besar = jejari(atas) * 1.0
        for _ in range(25):     # bulatkan kelim: tiada penjuru tajam yang terkeluar
            baru = {}
            for v in tepi:
                j = [e.other_vert(v).co for e in v.link_edges if e.is_boundary]
                baru[v] = v.co * 0.5 + (j[0] + j[1]) * 0.25 if len(j) == 2 else v.co.copy()
            for v, c in baru.items():
                v.co = c
            c = np.array([v.co for v in tepi])
            pusat, nisbah = c.mean(0), 1 + (besar / jejari(c) - 1) * 0.35
            for v in tepi:
                v.co.x, v.co.y = pusat[0] + (v.co.x - pusat[0]) * nisbah, pusat[1] + (v.co.y - pusat[1]) * nisbah
            jala.lembut(b, 1, 0.4, lambda v: v.is_boundary or v.co.x * s < 0 or v.co.z > rata + had * 0.6)
        # kain di antara kelim dan kaki seluar turut mengecil semasa dilicinkan: kembalikan supaya kaki seluar jatuh lurus tanpa bucu
        for _ in range(3):
            kaki = [v for v in b.verts if v.co.x * s > 0 and v.co.z < rata + had * 1.1]
            c = np.array([v.co for v in kaki])
            aras = rata + np.linspace(0, had, 6)
            dekat = [c[np.abs(c[:, 2] - a) < had * 0.12] for a in aras]
            pusat = np.array([d[:, :2].mean(0) for d in dekat])
            ada = np.array([jejari(d) for d in dekat])
            mahu = np.linspace(ada[0] * 0.985, ada[-1], 6)
            for v in kaki:
                p = [float(np.interp(v.co.z, aras, pusat[:, i])) for i in (0, 1)]
                q = float(np.interp(v.co.z, aras, mahu / ada))
                v.co.x, v.co.y = p[0] + (v.co.x - p[0]) * q, p[1] + (v.co.y - p[1]) * q
    b.to_mesh(o.data)
    b.free()


def buang_atas(objek_, z):
    """Buang bahagian yang tersembunyi di bawah baju luar, supaya kain tidak menembusi kain semasa berjalan."""
    for o in objek_:
        b = jala.baca(o)
        jala.potong(b, (0, 0, z), (0, 0, 1))
        b.to_mesh(o.data)
        b.free()


class Leher:
    """Garis leher baju: bujur di keliling pangkal leher, diukur pada leher badan itu sendiri. depan: lebih besar = lebih rendah di hadapan.
    tajam: 2 = bulat, lebih kecil = berbentuk V di hadapan."""

    def __init__(self, langgar, uk, luas=1.20, depan=1.30, tajam=2.0):
        p = np.array([v.co for v in langgar.data.vertices])
        p = p[(abs(p[:, 2] - uk.leher.z - 0.030 * uk.k) < 0.012 * uk.k) & (abs(p[:, 0]) < 0.10 * uk.k)]
        self.cy = (p[:, 1].min() + p[:, 1].max()) / 2
        self.rx, self.ry = abs(p[:, 0]).max() * luas, (p[:, 1].max() - p[:, 1].min()) / 2
        self.depan, self.belakang, self.tajam, self.z = self.ry * depan, self.ry * luas * 0.98, tajam, uk.leher.z - 0.20 * uk.k

    def __call__(self, c):
        """1 pada garis leher, kurang di dalam bukaan."""
        if c[2] < self.z:
            return 9.0
        y = c[1] - self.cy
        p, r = (self.tajam, self.depan) if y < 0 else (2.0, self.belakang)
        return ((abs(c[0]) / self.rx) ** p + (abs(y) / r) ** p) ** (1 / p)

    def potong(self, b, kali=2):
        """Buang kain di dalam bukaan dan letakkan tepinya tepat pada garis leher."""
        for _ in range(kali):
            dekat = [e for e in b.edges if any(self(v.co) < 1.9 for v in e.verts)]
            bmesh.ops.subdivide_edges(b, edges=dekat, cuts=1, use_grid_fill=True, smooth=0.6)
            bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
        bmesh.ops.delete(b, geom=[f for f in b.faces if self(f.calc_center_median()) < 1], context='FACES')
        pokok = BVHTree.FromBMesh(b)
        for v in b.verts:
            if v.is_boundary and self(v.co) < 1.6:
                k = self(v.co)
                q = Vector((v.co.x / k, self.cy + (v.co.y - self.cy) / k, v.co.z))
                v.co = pokok.find_nearest(q)[0]
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        b.verts.ensure_lookup_table()


def baju(nama, langgar, rangka, uk, z_bawah, lengan, leher=(1.20, 1.30, 2.0), segi=2600, ruang=(0.012, 0.030), ruang_lengan=(0.012, 0.022), pinggang=0.0, kembang_bawah=0.0,
         kembang=0.03, lenturan=2.0, bingkai=52, rapat=False, benih=3, dalam=None):
    """Baju yang dijahit daripada permukaan bantu badan, kemudian dibiarkan mendap dengan simulasi kain.

    lengan: hujung lengan baju (0 bahu, 1 siku, 2 pergelangan). leher: (luas, depan, tajam) untuk kelas Leher. dalam: sarung atau seluar siap yang dipakai di bawah baju ini. ruang: kelonggaran di dada dan di bawah.
    pinggang: berapa banyak baju dirapatkan di pinggang (0..1). kembang_bawah: meter tambahan pada kelim bagi setiap meter di bawah pinggang."""
    k = uk.k
    langgar.modifiers.clear()
    langgar.modifiers.new('rangka', 'ARMATURE').object = rangka
    labuh = z_bawah < uk.pinggul.z - 0.02 * k
    if labuh or rapat:
        rapat_kaki(rangka, uk)
    turun_lengan(rangka, bingkai * 2 // 3)
    pose = salin_pose(langgar)
    lapis = None
    if dalam:
        dalam.modifiers.clear()
        dalam.modifiers.new('rangka', 'ARMATURE').object = rangka
        lapis = salin_pose(dalam)
    b = jala.kumpulan(pose, 'helper-tights')
    z_potong = max(z_bawah, uk.pinggul.z + 0.015 * k)
    jala.potong(b, (0, 0, z_potong), (0, 0, -1), lambda f: abs(f.calc_center_median().x) < uk.bahu.x * 1.25)
    d = b.verts.layers.deform.active
    satah = []
    for s, n in ((1, 'l'), (-1, 'r')):
        idx = [pose.vertex_groups[t + n].index for t in ('upperarm_', 'lowerarm_', 'hand_')]
        p, u = uk.lengan(lengan, s)
        jala.potong(b, p + u * 0.045 * k, u, lambda f: all(sum(v[d].get(i, 0) for i in idx) > 0.5 for v in f.verts))
        satah.append((p, u, s))
    jala.terbesar(b)
    L = Leher(pose, uk, *leher)
    L.potong(b)
    jala.lembut(b, 3, 0.5)
    b = jala.seragam(b, segi)
    for p, u, s in satah:
        jala.pangkas(b, p, u, lambda v: v.co.x * s > uk.bahu.x + 0.015 * k)
    jala.terbesar(b)
    ketiak = uk.bahu.z - 0.085 * k
    badan_ = lambda v: abs(v.co.x) < uk.bahu.x * 0.98
    if pinggang < 1:        # kain jatuh lurus dari dada dan punggung
        jala.cembung(b, lambda v: (1 - pinggang) * halus(ketiak - v.co.z, 0, 0.06 * k) if badan_(v) else 0, 0.016 * k)
    jala.lembut(b, 10, 0.5)
    b.normal_update()
    b.verts.index_update()
    jarak = {}
    for v in b.verts:
        s = 1 if v.co.x > 0 else -1
        p, u = uk.lengan(0, s)
        t = (v.co - p).dot(u)
        kl = halus(abs(v.co.x), uk.bahu.x - 0.027 * k, uk.bahu.x + 0.023 * k) * halus(t, -0.02 * k, 0.05 * k)
        bdn = ruang[0] + (ruang[1] - ruang[0]) * halus(uk.bahu.z - 0.05 * k - v.co.z, 0, 0.18 * k)
        bdn *= 1 - 0.75 * pinggang * math.exp(-((v.co.z - uk.pinggang) / (0.05 * k)) ** 2)
        lgn = ruang_lengan[0] + (ruang_lengan[1] - ruang_lengan[0]) * halus(t, 0, 0.18 * k)
        rapat_leher = 0.35 + 0.65 * halus(L(v.co), 1.0, 1.6)
        v.co += v.normal * k * (bdn * (1 - kl) + lgn * kl) * rapat_leher
        jarak[v.index] = k * (0.55 * bdn * (1 - kl) + 0.85 * lgn * kl) * rapat_leher
    luar_badan(b, jala.bvh(pose), jarak)
    if labuh:       # sambung ke bawah gelung demi gelung, mengikut selubung kedua-dua kaki
        K = Keratan([pose] + [lapis] * bool(dalam), uk, z_bawah - 0.02, z_potong + 0.02, uk.bahu.x * 1.2)
        tepi = [e for e in b.edges if e.is_boundary and max(v.co.z for v in e.verts) < z_potong + 0.03 * k]
        for e in tepi:
            for v in e.verts:
                v.co.z = z_potong
        langkah = math.sqrt(sum(f.calc_area() for f in b.faces) / len(b.faces))
        n = max(2, round((z_potong - z_bawah) / langkah))
        asal = {}
        for v in {v for e in tepi for v in e.verts}:
            a = math.atan2(v.co.x, -(v.co.y - K.cy))
            asal[v] = (a, math.hypot(v.co.x, v.co.y - K.cy))
        for i in range(1, n + 1):
            z = z_potong + (z_bawah - z_potong) * i / n
            g = bmesh.ops.extrude_edge_only(b, edges=tepi)['geom']
            baru = {v for v in g if isinstance(v, bmesh.types.BMVert)}
            lanjut = {}
            for v in baru:
                w = next(e.other_vert(v) for e in v.link_edges if e.other_vert(v) in asal)
                a, r0 = asal[w]
                r = max(K(a, z) + ruang[1] * k * 0.8, r0 + kembang_bawah * (z_potong - z))
                v.co = (math.sin(a) * r, K.cy - math.cos(a) * r, z)
                lanjut[v] = (a, r0)
            tepi = [e for e in g if isinstance(e, bmesh.types.BMEdge) and all(v in baru for v in e.verts)]
            asal = lanjut
        jala.lembut(b, 3, 0.4, lambda v: v.co.z > z_potong + 0.04 * k or v.is_boundary)
        bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    if dalam:
        luar_lapis(b, lapis, 0.007 * k)
    b = jala.padat(b)
    rendah = b.copy()
    jala.subbahagi(b, 1, 0.3)
    tinggi = jala.objek(nama + '_tinggi', b)
    co = np.array([v.co for v in tinggi.data.vertices])
    pin = 1 - _halus(np.array([L(c) for c in co]), 1.03, 1.30)
    mula = co + np.array([v.normal for v in tinggi.data.vertices]) * _bising(co, 12 / k, 0.004 * k, benih)[:, None] * (1 - pin)[:, None]
    tinggi.data.vertices.foreach_set('co', mula.ravel())
    jala.kain(tinggi, [langgar] + [dalam] * bool(dalam), pin, bingkai, lenturan=lenturan, tegang=28, jisim=0.17, kembang=kembang)
    jala.pindah_berat(pose, tinggi, licin=14, asal=co)
    if labuh:
        w = baca_berat(tinggi)
        for i, c in enumerate(co):
            t = halus(uk.pinggul.z + 0.07 * k - c[2], 0, 0.09 * k)
            if t > 0:
                q = berat_kaki(uk, c)
                w[i] = {n: w[i].get(n, 0) * (1 - t) + q.get(n, 0) * t for n in set(w[i]) | set(q)}
        jala.tetap_berat(tinggi, w)
    jala.lepas_pose(tinggi, rangka, bingkai)
    jala.lembut_objek(tinggi, 2)
    b = jala.baca(tinggi)       # hujung lengan ada kelim berjahit, jadi tidak bergulung
    hujung = lambda v: abs(v.co.x) > uk.bahu.x + 0.015 * k and max((v.co - t).dot(u) for t, u, _ in satah) > -0.030 * k
    for _ in range(14):
        jala.lembut(b, 1, 0.5, lambda v: not hujung(v))
    b.to_mesh(tinggi.data)
    b.free()
    tegak(rangka)
    langgar.modifiers.clear()
    bpy.data.objects.remove(pose)
    if dalam:
        dalam.modifiers.clear()
        bpy.data.objects.remove(lapis)
        b = jala.baca(tinggi)
        luar_lapis(b, dalam, 0.004 * k)
        b.to_mesh(tinggi.data)
        b.free()
    return turunkan(tinggi, rendah, nama)


# ---------- seluar ----------
def seluar(nama, langgar, uk, z_hem, jejari, segi=2200, kembang=0.02, lenturan=3.0, masuk=False, z_atas=None, benih=8, hem=0.35):
    """Seluar. jejari: senarai (pecahan dari pinggul ke buku lali, jejari kaki seluar). masuk: hujung kaki seluar rapat ke betis, di dalam pembalut. hem: berapa kuat kelim mengekalkan bentuk bulatnya."""
    k = uk.k
    z_atas = z_atas or uk.pinggang + 0.036 * k
    langgar.modifiers.clear()
    b = jala.kumpulan(langgar, 'helper-tights')
    pokok = jala.bvh(langgar)
    jala.potong(b, (0, 0, z_atas), (0, 0, 1), lambda f: abs(f.calc_center_median().x) < 0.25 * k)
    # dipotong lebih panjang dahulu: jala seragam hampir menutup lubang di hujungnya, kemudian dipangkas tepat pada kelim
    jala.potong(b, (0, 0, max(z_hem - 0.045 * k, 0.055)), (0, 0, -1))
    jala.terbesar(b)
    jala.lembut(b, 3, 0.5)
    b = jala.seragam(b, segi)
    jala.pangkas(b, (0, 0, z_hem), (0, 0, -1))
    jala.terbesar(b)
    jala.lembut(b, 4, 0.5)
    jala.cembung(b, lambda v: halus(v.co.z, uk.pinggul.z - 0.077 * k, uk.pinggul.z - 0.002 * k), 0.03 * k)
    jala.lembut(b, 12, 0.5)
    b.normal_update()
    panjang = uk.pinggul.z - uk.kaki.z
    for v in b.verts:
        s = 1 if v.co.x > 0 else -1
        g = halus(uk.pinggul.z + 0.023 * k - v.co.z, 0, 0.12 * k)       # 0 di pinggul, 1 di paha
        t = (uk.pinggul.z - v.co.z) / panjang
        p = uk.paksi_kaki(min(v.co.z, uk.pinggul.z))
        px = p.x * s + 0.004 * k * s * g
        r = Vector((v.co.x - px, v.co.y - p.y, 0))
        mahu = float(np.interp(t, [a for a, _ in jejari], [x * k for _, x in jejari]))
        u = halus(t, 0, 0.35)
        lebar = max((r.length + 0.014 * k) * (1 - u) + mahu * u, r.length + 0.008 * k)
        paha = Vector((px, p.y, v.co.z)) + r.normalized() * lebar
        if paha.x * s < 0.004:
            paha.x = 0.004 * s
        v.co = (v.co + v.normal * k * (0.018 - 0.006 * halus(v.co.z, uk.pinggang - 0.02 * k, uk.pinggang + 0.03 * k))).lerp(paha, g)
    jala.lembut(b, 2, 0.4)
    b = jala.padat(b)
    rendah = b.copy()
    jala.subbahagi(b, 1, 0.3)
    tinggi = jala.objek(nama + '_tinggi', b)
    co = np.array([v.co for v in tinggi.data.vertices])
    pin = _halus(co[:, 2], z_atas - 0.06 * k, z_atas - 0.03 * k)
    sasaran = co.copy()
    if masuk:
        pin = np.maximum(pin, 1 - _halus(co[:, 2], z_hem + 0.03 * k, z_hem + 0.06 * k))
    else:
        pin = np.maximum(pin, hem * (1 - _halus(co[:, 2], z_hem + 0.015 * k, z_hem + 0.10 * k)))
    for i, c in enumerate(co):
        if c[2] > z_atas - 0.09 * k or (masuk and c[2] < z_hem + 0.08 * k):
            t, n, _, _ = pokok.find_nearest(Vector(c))
            sasaran[i, :2] = (t + n * (0.005 if c[2] > uk.pinggul.z else 0.009 * k))[:2]
    mula = co + np.array([v.normal for v in tinggi.data.vertices]) * _bising(co, 8 / k, 0.006 * k, benih)[:, None] * (1 - pin)[:, None]
    tinggi.data.vertices.foreach_set('co', mula.ravel())
    b = jala.baca(tinggi)       # semua kain mesti bermula di luar kaki, jika tidak simulasi menariknya sampai koyak
    b.verts.index_update()
    luar_badan(b, pokok, {v.index: (0.0085 if masuk and v.co.z < z_hem + 0.06 * k else 0.007) * k for v in b.verts})
    b.to_mesh(tinggi.data)
    b.free()
    jala.kain(tinggi, [langgar], pin, 40, lenturan=lenturan, tegang=40, jisim=0.12, kembang=kembang, sasaran=sasaran)
    bpy.context.scene.frame_set(1)
    if not masuk:
        ratakan_kelim(tinggi, z_hem, 0.09 * k)
    jala.lembut_objek(tinggi, 2)
    langgar.modifiers.clear()
    return turunkan(tinggi, rendah, nama)


# ---------- sarung ----------
def sarung(nama, langgar, rangka, uk, z_atas, z_bawah, ruang=(0.006, 0.026), kembang=0.02, lenturan=2.5, nu=40, nv=24, benih=5, sudut=0.55, lebar=0.95, lelaki=False, dalam=(), berat=None):
    """Kain sarung yang dililit: rapat di pinggang, jatuh lurus ke buku lali, dengan satu lapisan yang bertindih di hadapan.

    sudut: tempat tepi lapisan itu, radian dari depan. lebar: lebar lapisan, radian. dalam: baju siap yang dipakai di bawah kain ini. berat: seluar dalam senarai itu; kain mengikut kaki sama seperti seluar."""
    k = uk.k
    langgar.modifiers.clear()
    langgar.modifiers.new('rangka', 'ARMATURE').object = rangka
    rapat_kaki(rangka, uk)
    pose, lapis_dalam = salin_pose(langgar), []
    for x in dalam:
        x.modifiers.clear()
        x.modifiers.new('rangka', 'ARMATURE').object = rangka
        lapis_dalam.append(salin_pose(x))
    K = Keratan([pose, *lapis_dalam], uk, z_bawah - 0.03, z_atas + 0.02, uk.bahu.x * 1.2)
    punggung = uk.pinggul.z - 0.03 * k
    besar = {}      # di bawah punggung kain tidak mengecil mengikut kaki

    def f(u, v):
        a, z = TAU * u, z_atas + (z_bawah - z_atas) * v
        t = halus(z_atas - z, 0, 0.10 * k)
        r = K(a, z) + k * (ruang[0] * (1 - t) + ruang[1] * t)
        if z < punggung:
            r0 = besar.setdefault(round(a, 5), K(a, punggung) + k * ruang[1])
            r = max(r, r0 * (0.90 if not lelaki else 0.94) + 0.010 * k * math.sin(7 * a + benih))
        return Vector((math.sin(a) * r, K.cy - math.cos(a) * r, z))
    bucu, muka = jala.grid(f, nu * 4, nv * 4, True)
    tinggi = jala.objek(nama + '_tinggi', (bucu, muka))
    jala.hadap_luar(tinggi, jala.bvh(pose))
    co = np.array(bucu)
    pin = _halus(co[:, 2], z_atas - 0.05 * k, z_atas - 0.015 * k)
    mula = co.copy()
    mula += np.array([v.normal for v in tinggi.data.vertices]) * _bising(co, 7 / k, 0.008 * k, benih)[:, None] * (1 - pin)[:, None]
    tinggi.data.vertices.foreach_set('co', mula.ravel())
    jala.kain(tinggi, [langgar, *dalam], pin, 46, lenturan=lenturan, tegang=22, kembang=kembang, jisim=0.35)
    jala.tetap_berat(tinggi, [berat_kaki(uk, c) for c in co])
    jala.lembut_objek(tinggi, 2)
    # jala rendah: setiap bucu keempat
    rendah = jala.grid_objek(nama, lambda u, v: tinggi.data.vertices[(round(u * nu) % nu) * 4 * (nv * 4 + 1) + round(v * nv) * 4].co.copy(), nu, nv, 1, 1, True, B.KAIN)
    jala.hadap_luar(rendah, jala.bvh(pose))
    def panjang_u(o, baris, tutup):     # panjang kain sebenar di sepanjang satu baris, supaya coraknya tidak teregang
        c = np.array([o.data.vertices[i * (baris + 1) + baris // 2].co for i in range(len(o.data.vertices) // (baris + 1))])
        return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([c, c[:1]]) if tutup else c, axis=0), axis=1))])
    panjang = panjang_u(rendah, nv, True)
    lilit = panjang[-1]
    for d in rendah.data.uv_layers.active.data:
        d.uv = (np.interp(d.uv.x, np.linspace(0, 1, len(panjang)), panjang), (1 - d.uv.y) * (z_atas - z_bawah))
    pokok = jala.bvh(rendah)
    # lapisan luar: tepi menegak yang jelas di satu sisi, hilang ke dalam kain di sisi lain
    def lapis(u, v):
        a = sudut - lebar * u
        z = z_atas - 0.004 + (z_bawah + 0.004 - z_atas) * v
        arah = Vector((math.sin(a), -math.cos(a), 0))
        kena, n, _, _ = pokok.ray_cast(Vector((0, K.cy, z)) + arah * 0.6, -arah)
        timbul = 0.0005 if u == 0 else 0.0045 * (1 - halus(u, 0.55, 1)) + 0.0006
        return (kena if kena else K.titik(a, z, ruang[1])) + arah * timbul
    rapat = lambda u, v: lapis(0 if u < 0.05 else 0.012 if u < 0.15 else (u - 0.1) / 0.9, v)
    lapisan = jala.grid_objek('lapisan', rapat, 10, nv, 1, z_atas - z_bawah, panel=B.KAIN)
    panjang = panjang_u(lapisan, nv, False)
    for d in lapisan.data.uv_layers.active.data:
        d.uv = (np.interp(d.uv.x, np.linspace(0, 1, len(panjang)), panjang) + lilit * 1.07, z_atas - z_bawah - d.uv.y)
    jala.hadap_luar(lapisan, jala.bvh(pose))
    for o in (rendah, lapisan):
        jala.tetap_berat(o, [berat_kaki(uk, v.co) for v in o.data.vertices])
    rendah = jala.gabung(nama, [rendah, lapisan])
    if berat:
        kaki = lapis_dalam[list(dalam).index(berat)]
        jala.pindah_berat(kaki, tinggi, licin=40)
        jala.pindah_berat(tinggi, rendah)
    for o in (tinggi, rendah):
        jala.lepas_pose(o, rangka, 1)
    tegak(rangka)
    for x in (langgar, *dalam):
        x.modifiers.clear()
    for x in (pose, *lapis_dalam):
        bpy.data.objects.remove(x)
    return tinggi, rendah


def lapik(o, uk, z, sisi=(0,)):
    """Lapisan gelap mendatar di dalam kelim, supaya hanya kain yang kelihatan dari bawah."""
    keluar = []
    for s in sisi:
        b = jala.baca(o)
        d = b.verts.layers.deform.active
        muka = [f for f in b.faces if (not s or f.calc_center_median().x * s > 0) and f.calc_center_median().z < z + 0.15 * uk.k]
        geom = list({v for f in muka for v in f.verts}) + list({e for f in muka for e in f.edges}) + muka
        g = bmesh.ops.bisect_plane(b, geom=geom, plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=1e-6)['geom_cut']
        tepi = [e for e in g if isinstance(e, bmesh.types.BMEdge)]
        # gelung terbesar sahaja; tepi lapisan bertindih tidak membentuk gelung
        titik = {}
        for e in tepi:
            for v in e.verts:
                titik.setdefault(v, []).append(e)
        belum, terbaik = {v for v, x in titik.items() if len(x) == 2}, []
        while belum:
            v = belum.pop()
            jalan, kini = [v], v
            while True:
                n = next((e.other_vert(kini) for e in titik[kini] if e.other_vert(kini) in belum), None)
                if n is None:
                    break
                belum.discard(n)
                jalan.append(n)
                kini = n
            if len(jalan) > len(terbaik):
                terbaik = jalan
        c = sum((v.co for v in terbaik), Vector()) / len(terbaik)
        bucu = [v.co + (c - v.co).normalized() * 0.006 for v in terbaik]      # 6 mm ke dalam, supaya tepinya tidak menembusi kain yang bergerak
        nama = {g.index: g.name for g in o.vertex_groups}
        berat = [{nama[i]: w for i, w in v[d].items()} for v in terbaik]
        me = bmesh.new()
        vs = [me.verts.new(p) for p in bucu]
        es = [me.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
        bmesh.ops.triangle_fill(me, use_beauty=True, use_dissolve=False, edges=es, normal=(0, 0, -1))
        for f in me.faces:
            if f.normal.z > 0:
                f.normal_flip()
        b.free()
        x = jala.objek('lapik', me)
        uv = x.data.uv_layers.new(name='UVMap')
        for l in x.data.loops:
            q = x.data.vertices[l.vertex_index].co
            uv.data[l.index].uv = ((q.x - c.x) * 0.12, (q.y - c.y) * 0.12)      # satu warna gelap, jadi petaknya kecil
        jala.tanda_panel(x, LAPIK)
        jala.tetap_berat(x, berat)
        keluar.append(x)
    return keluar


# ---------- leher, belah dan kolar rebah ----------
class Gelung:
    """Tepi leher sebuah baju sebagai garis licin yang tertutup, bermula di tengah depan dan bergerak ke kiri watak (+X)."""

    def __init__(self, o, uk, n=80, licin=8):
        b = jala.baca(o)
        tepi = {}
        for e in b.edges:
            if e.is_boundary:
                for v in e.verts:
                    tepi.setdefault(v, []).append(e)
        belum, jalan = set(tepi), []
        while belum:        # gelung tepi yang paling tinggi ialah leher
            kini = belum.pop()
            ini = [kini]
            while True:
                kini = next((e.other_vert(kini) for e in tepi[kini] if e.other_vert(kini) in belum), None)
                if kini is None:
                    break
                belum.discard(kini)
                ini.append(kini)
            if len(ini) > 12 and np.ptp([v.co.x for v in ini]) < 0.4 * uk.k and (not jalan or sum(v.co.z for v in ini) / len(ini) > sum(v.co.z for v in jalan) / len(jalan)):
                jalan = ini
        p = np.array([v.co for v in jalan])
        b.free()
        i = int(np.argmin(np.abs(p[:, 0]) + (p[:, 1] > p[:, 1].mean()) * 9))
        p = np.roll(p, -i, 0)
        if p[len(p) // 4, 0] < 0:       # bergerak ke kiri watak dahulu
            p = np.vstack([p[:1], p[:0:-1]])
        p = np.vstack([p, p[:1]])
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        s = np.linspace(0, d[-1], n + 1)[:-1]
        p = np.stack([np.interp(s, d, p[:, c]) for c in range(3)], 1)
        for _ in range(licin):
            p = 0.5 * p + 0.25 * (np.roll(p, 1, 0) + np.roll(p, -1, 0))
        self.p, self.n, self.panjang = p, n, float(d[-1])
        self.pokok = jala.bvh(o)
        self.tengah = Vector(p.mean(0))

    def titik(self, u):
        i = (u % 1) * self.n
        a = int(i) % self.n
        c = Vector(self.p[a]).lerp(Vector(self.p[(a + 1) % self.n]), i - int(i))
        t = (Vector(self.p[(a + 2) % self.n]) - Vector(self.p[(a - 1) % self.n])).normalized()
        n = Vector()
        for d in (Vector(), t * 0.012, t * -0.012):
            n += self.pokok.find_nearest(c + d)[1]
        n.normalize()
        luar = t.cross(n).normalized()
        if luar.dot(c - self.tengah) < 0:
            luar = -luar
        return c, n, luar

    def jalur(self, nama, profil, u0=0.0, u1=1.0, nu=48, panel=B.KOLAR, lebar=lambda u: 1.0):
        """Jalur di sepanjang leher. profil: senarai (jarak ke luar dari tepi, timbul). lebar(u) mendarab jarak."""
        tutup = u1 - u0 >= 0.9999

        def f(u, v):
            q = u0 + (u1 - u0) * u
            c, n, luar = self.titik(q)
            d, h = profil[round(v * (len(profil) - 1))]
            d = d * (lebar(u) if d > 0 else 1)
            if d <= 0:
                return c + luar * d + n * h
            p = c + luar * d
            t, m, _, _ = self.pokok.find_nearest(p)
            return t + m * h
        o = jala.grid_objek(nama, f, nu, len(profil) - 1, self.panjang * (u1 - u0), max(d for d, _ in profil) + 0.012, tutup, panel)
        return o


def bis(L, lebar=0.013, k=1.0):
    """Kain nipis yang menutup tepi leher bulat."""
    return L.jalur('bis', [(0.0015, -0.004), (-0.0015, -0.001), (-0.001, 0.0018), (0.003 * k, 0.0026), (lebar * k - 0.001, 0.0024), (lebar * k, 0.0003)])


def kolar_rebah(L, lebar, k, celah=0.018, bulat=False):
    """Kolar yang terletak rata di bahu, terbuka di tengah depan. bulat: hujungnya membulat (gaun budak)."""
    def lb(u):
        h = min(u, 1 - u) * 2
        return (0.35 + 0.65 * math.sin(min(h / 0.16, 1) * math.pi / 2)) if bulat else 1 + 0.25 * max(0, 1 - h / 0.10)
    p = [(0.001, -0.003), (-0.002, 0.001), (-0.001, 0.0055), (0.004 * k, 0.0075), (lebar * k * 0.5, 0.0062), (lebar * k * 0.92, 0.0052), (lebar * k, 0.0046), (lebar * k * 0.985, 0.0012)]
    o = L.jalur('kolar', p, celah, 1 - celah, 52, B.KOLAR, lb)
    return o


def belah(pokok, uk, z0, z1, lebar=0.026, x=0.0, nv=14, timbul=0.0026):
    """Kelepet menegak di tengah depan."""
    d = Vector((0, 1, 0))
    return B.tampalan('belah', pokok, lambda u, v: (x + (u - 0.5) * lebar, -1, z0 + (z1 - z0) * v), d, 4, nv, lebar, abs(z1 - z0), timbul, B.BELAH)


def butang(pokok, x, z, jejari=0.0052, timbul=0.0004):
    t = jala.tampal(pokok, (x, -1, z), (0, 1, 0), timbul)
    _, n, _, _ = pokok.find_nearest(t)
    return B.butang(t, n, jejari)
