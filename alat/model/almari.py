"""Set pakaian setiap kumpulan orang. jahit(kumpulan, wajah) membina semua bahagian yang disenaraikan dalam ujian/aset.spec.js.

Jala tinggi untuk membakar lipatan kain disimpan sebagai <bahagian>_tinggi. Polis memakai seragam konstabel yang sudah diluluskan (konstabel.py).
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector

import badan
import busana as S
import butiran as B
import jala
import pakaian
import tekstur

TAU = 2 * math.pi


# ---------- kemasan ----------
def siapkan(nama, tinggi, rendah, uk, bahagian=(), kelim=None, tegak_y=None, ringkas=1.0):
    """UV, kelim, berat tulang dan butiran untuk satu baju atau seluar. bahagian: tampalan yang dibuat di atas jala rendah."""
    luar = jala.bvh(tinggi)
    y0 = uk.pinggul.y if tegak_y is None else tegak_y
    bx = uk.bahu.x

    def kelas(f):
        c = f.calc_center_median()
        if abs(c.x) > bx * 1.08 and c.z > uk.tangan.z - 0.05 * uk.k:
            s = 1 if c.x > 0 else -1
            p, u = uk.lengan(0, s)
            t = (c - p).dot(u)
            return (10 if s > 0 else 20) + (c.y < (p + u * t).y)
        return int(c.y < y0)
    if ringkas < 1:
        tekstur.ringkas(rendah, ringkas)
    for o in (rendah, tinggi):
        if 'panel' not in o.data.attributes:
            jala.tanda_panel(o, B.KAIN)
        jala.uv_buka(o, kelas)
        if kelim:
            B.kelim(o, kelim, 0.016 * uk.k, 0.0024, 0.0032)
    jala.pindah_berat(tinggi, rendah, licin=1)
    for x in bahagian:
        jala.hadap_luar(x, luar)
        if not x.vertex_groups:
            jala.pindah_berat(tinggi, x)
    if bahagian:
        jala.gabung(nama, [rendah, *bahagian])
    return rendah


def kaku(o, tulang='head'):
    jala.tetap_berat(o, [{tulang: 1.0}] * len(o.data.vertices))
    return o


# ---------- topi ----------
class Topi(B.Songkok):
    """Garis bawah sama seperti songkok, diukur pada tempurung kepala semua orang dalam kumpulan."""

    def __init__(self, kepala, longgar=0.0075):
        super().__init__(kepala)
        self.ax += longgar - 0.004
        self.ay += longgar - 0.004

    def gelung(self, nama, profil, nu, panel, lu=0.60, lv=0.26, kedut=0.0, tambah=None):
        """profil: (skala jejari, tinggi di atas garis bawah, anjakan x, kecondongan z terhadap x). tambah(sudut, jejari, tinggi): tambahan jejari dan tinggi."""
        n = len(profil) - 1

        def f(u, v):
            r, h, dx, c = profil[round(v * n)]
            a = TAU * u
            if tambah:
                dr, dz = tambah(a, r, h)
                r, h = r + dr, h + dz
            cx, cy = math.sin(a), -math.cos(a)
            k = (abs(cx) ** 2.2 + abs(cy) ** 2.2) ** (-1 / 2.2)
            x, y = cx * k * self.ax * r, self.cy + cy * k * self.ay * r
            lebih = kedut * max(0, r - 1.02) / 0.12 * (math.sin(5 * a + 1.3) + 0.6 * math.sin(9 * a + 0.4))
            return Vector((x * (1 + lebih) + dx, y, self.bawah(self.cy + cy * k * self.ay) + h + c * x + 0.3 * lebih * self.ax))
        return jala.grid_objek(nama, f, nu, n, lu, lv, True, panel)


def beret(T):
    """Beret gelap yang ditarik ke sebelah kanan pemakai, dengan jalur kulit di tepi bawah."""
    p = [(0.975, 0.014, 0, 0), (0.995, 0.000, 0, 0), (1.012, 0.002, 0, 0), (1.014, 0.018, 0, 0), (1.004, 0.021, 0, 0), (1.060, 0.026, -0.005, 0.06), (1.140, 0.032, -0.018, 0.17), (1.150, 0.042, -0.026, 0.27),
         (1.050, 0.058, -0.024, 0.30), (0.850, 0.069, -0.018, 0.28), (0.550, 0.075, -0.010, 0.22), (0.250, 0.076, -0.004, 0.17), (0.002, 0.076, 0, 0.15)]
    o = T.gelung('beret', p, 44, S.BULU, kedut=0.022)
    b = jala.baca(o)
    lp = b.faces.layers.int['panel']
    for f in b.faces:
        if f.calc_center_median().z < T.bawah(f.calc_center_median().y) + 0.019:
            f[lp] = B.KULIT_LEMBU
    b.to_mesh(o.data)
    b.free()
    return kaku(o)


def topi_bintang(T):
    """Topi kain lembut dengan muncung pendek dan satu bintang merah kecil."""
    p = [(0.970, 0.016, 0, 0), (0.992, 0.000, 0, 0), (1.012, 0.001, 0, 0), (1.016, 0.030, 0, 0), (1.010, 0.033, 0, 0), (1.040, 0.040, 0, 0), (1.065, 0.055, 0, 0.02), (1.060, 0.070, 0, 0.03), (1.010, 0.083, 0, 0.03), (0.900, 0.090, 0, 0.03),
         (0.600, 0.094, 0, 0.02), (0.300, 0.095, 0, 0.01), (0.002, 0.095, 0, 0)]
    mahkota = T.gelung('topi_bintang', p, 36, B.KAIN, kedut=0.012)

    def muncung(u, v):      # atas kemudian bawah, supaya muncung nampak tebal
        a = (u - 0.5) * 1.95
        t, atas = (v / 0.5, True) if v <= 0.5 else ((1 - v) / 0.5, False)
        panjang = 0.046 * math.cos(a * 0.80) ** 0.7
        c = T.titik(a, 1.010, 0)
        arah = Vector((math.sin(a) * 0.55, -math.cos(a) * 0.9 - 0.1, 0)).normalized()
        q = c + arah * (panjang * t) + Vector((0, 0, 0.007 - 0.020 * t * t - 0.006 * (1 - math.cos(a))))
        return q - Vector((0, 0, 0 if atas else 0.0030 * (1 if t < 0.97 else 0.4)))
    m = jala.grid_objek('muncung', muncung, 18, 8, 0.20, 0.10, panel=B.KAIN)
    c = T.titik(0, 1.030, 0)
    pusat = Vector((0, c.y - 0.0035, c.z + 0.052))

    def bintang(u, v):
        a = TAU * u
        i = round(u * 10) % 10
        r = (0.0125 if i % 2 == 0 else 0.0125 * 0.42) * (1 - v)
        return pusat + Vector((math.sin(a) * r, -0.0010 - 0.0022 * v + (0.0025 if v == 0 else 0), math.cos(a) * r))
    s = jala.grid_objek('bintang', lambda u, v: bintang(u, (0, 0.02, 0.999)[round(v * 2)]), 10, 2, 0.03, 0.013, True, S.BINTANG)
    pokok = jala.bvh(mahkota)
    for v in s.data.vertices:
        t, n, _, _ = pokok.find_nearest(v.co)
        v.co.y = min(v.co.y, t.y - 0.0012)
    for x in (m, s):
        jala.hadap_luar(x, pokok)
    return kaku(jala.gabung('topi_bintang', [mahkota, m, s]))


def ikat_kepala(T, rambut):
    """Kain yang dilipat dan diikat di keliling kepala, dengan simpul di belakang kiri."""
    p = np.array([v.co for o in rambut for v in o.data.vertices])
    p = p[(p[:, 2] > 1.592) & (p[:, 2] < 1.650)]
    a = np.arctan2(p[:, 0], -(p[:, 1] - T.cy))
    r = np.hypot(p[:, 0], p[:, 1] - T.cy)
    asas = np.array([np.hypot(T.titik(q, 1, 0).x, T.titik(q, 1, 0).y - T.cy) for q in np.arange(72) * TAU / 72])
    j = np.array([np.percentile(r[np.abs((a - i * TAU / 72 + math.pi) % TAU - math.pi) < 0.12], 97) if (np.abs((a - i * TAU / 72 + math.pi) % TAU - math.pi) < 0.12).any() else 0 for i in range(72)])
    j = np.clip(j, asas - 0.002, asas + 0.012)
    for _ in range(6):
        j = np.maximum(j, 0.5 * j + 0.25 * (np.roll(j, 1) + np.roll(j, -1)))

    def f(u, v):
        q = TAU * u
        d, z = ((-0.006, 0.006), (0.0015, 0.000), (0.0045, 0.006), (0.0040, 0.014), (0.0060, 0.017), (0.0055, 0.026), (0.0035, 0.030), (0.0050, 0.034), (0.0030, 0.042), (-0.006, 0.040))[round(v * 9)]
        jj = np.interp(u * 72, np.arange(73), np.r_[j, j[0]]) + d
        z += 0.0025 * math.sin(3 * q + v * 4)
        return Vector((math.sin(q) * jj, T.cy - math.cos(q) * jj, T.bawah(T.cy - math.cos(q) * jj) + 0.004 + z))
    o = jala.grid_objek('ikat_kepala', f, 48, 9, 0.62, 0.07, True, B.KAIN)
    q = 2.55        # simpul
    pusat = f(q / TAU, 5 / 9) + Vector((math.sin(q), -math.cos(q), 0)) * 0.006
    sisi, luar = Vector((math.cos(q), math.sin(q), 0)), Vector((math.sin(q), -math.cos(q), 0))
    simpul = jala.grid_objek('simpul', lambda u, v: pusat + sisi * (0.014 * math.cos(TAU * u) * math.sin(math.pi * v)) + luar * (0.010 * math.sin(TAU * u) * math.sin(math.pi * v)) + Vector((0, 0, 0.017 * math.cos(math.pi * v))), 10, 6, 0.06, 0.04, True, B.KAIN)
    ekor = []
    for d, pj in ((-1, 0.085), (1, 0.070)):
        def g(u, v, d=d, pj=pj):
            t, atas = (v / 0.5, 1) if v <= 0.5 else ((1 - v) / 0.5, -1)
            l = 0.010 + 0.012 * u
            return pusat + luar * (0.004 + 0.010 * math.sin(2.2 * u) + 0.0009 * atas) + sisi * (d * 0.030 * u + (t - 0.5) * 2 * l * 0.8) + Vector((0, 0, -pj * u - 0.006 * abs(t - 0.5)))
        ekor.append(jala.grid_objek('ekor', g, 6, 6, pj, 0.05, panel=B.KAIN))
    return kaku(jala.gabung('ikat_kepala', [o, simpul, *ekor]))


def pisah_rambut(nama, T, kulit):
    """Rambut di dalam topi menjadi rambut_atas_<nama>, supaya topi boleh ditanggalkan."""
    o = bpy.data.objects['rambut_' + nama]
    gaya = o.data.materials[0].name.split('_')[1].split('.')[0]
    B.pangkas_rambut(o, T, jala.bvh(kulit))
    atas = bpy.data.objects['rambut_atas']
    petak = o.get('petak_rambut', 1.0)
    B.kulit_kepala(atas, kulit, T, tuple(x * petak for x in tekstur.titik_legap(badan.MH / f'hair/{gaya}/{gaya}_diffuse.png')))
    kepala = bpy.data.objects['kulit_kepala']
    tekstur.ringkas(kepala, 0.45, lambda c: True)
    kepala.data.materials.append(o.data.materials[0])
    kaku(jala.gabung('rambut_atas_' + nama, [atas, kepala]))
    kaku(o)
    for x in (o, bpy.data.objects['rambut_atas_' + nama]):
        for f in x.data.polygons:
            f.use_smooth = True


# ---------- kelengkapan ----------
def reben(nama, pokok, laluan, lebar, timbul=0.0045, tebal=0.0022, nu=48, tutup=False, panel=None):
    """Tali rata di sepanjang laluan titik, melekat pada pakaian. Pulangkan (objek, titik, tangen, normal)."""
    p = np.array(laluan, float)
    if tutup:
        p = np.vstack([p, p[:1]])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    n = nu if tutup else nu + 1
    q = np.stack([np.interp(np.linspace(0, d[-1], nu + 1)[:n], d, p[:, c]) for c in range(3)], 1)
    titik, normal = [], []
    for c in q:
        t, m, _, _ = pokok.find_nearest(Vector(c))
        titik.append(t)
        normal.append(m)
    titik, normal = np.array(titik) + np.array(normal) * timbul, np.array(normal)
    jiran = (lambda a: (np.roll(a, 1, 0) + np.roll(a, -1, 0)) / 2) if tutup else (lambda a: np.vstack([a[:1], (a[:-2] + a[2:]) / 2, a[-1:]]))
    for _ in range(4):
        titik, normal = 0.5 * titik + 0.5 * jiran(titik), 0.5 * normal + 0.5 * jiran(normal)
    for i, c in enumerate(titik):       # selepas dilicinkan, tali masih mesti di luar kain
        t, m, _, _ = pokok.find_nearest(Vector(c))
        jarak = (Vector(c) - t).dot(m)
        if jarak < timbul * 0.7:
            titik[i] = c + np.array(m) * (timbul * 0.7 - jarak)
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    tangen = (np.roll(titik, -1, 0) - np.roll(titik, 1, 0)) if tutup else np.gradient(titik, axis=0)
    tangen /= np.linalg.norm(tangen, axis=1, keepdims=True)
    sisi = np.cross(tangen, normal)
    prof = [(-0.5, -timbul * 0.9), (-0.5, 0), (-0.46, tebal), (0, tebal * 1.15), (0.46, tebal), (0.5, 0), (0.5, -timbul * 0.9)]

    def f(u, v):
        i = round(u * nu) % n if tutup else round(u * nu)
        a, h = prof[round(v * 6)]
        return Vector(titik[i] + sisi[i] * a * lebar + normal[i] * h)
    o = jala.grid_objek(nama, f, nu, 6, d[-1], lebar * 1.3, tutup, S.TALI_KAIN if panel is None else panel)
    return o, titik, tangen, normal


def kotak(nama, pusat, kanan, atas, luar, saiz, bulat, panel, lengkung=0.0, segmen=2):
    """Kotak lembut berorientasi. saiz: lebar, tinggi, tebal."""
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * saiz[0], v.co.y * saiz[2], v.co.z * saiz[1]))
    bmesh.ops.bevel(b, geom=list(b.edges), offset=bulat, segments=segmen, profile=0.6, affect='EDGES')
    o = jala.objek(nama, b)
    for v in o.data.vertices:
        x, y, z = v.co
        v.co = pusat + kanan * x + atas * z + luar * (y - lengkung * x * x)
    jala.tanda_panel(o, panel)
    jala.uv_buka(o, lambda f: tuple(round(c) for c in f.normal) if max(abs(c) for c in f.normal) > 0.85 else 'tepi')
    return o


def tali_dada(baju):
    """Tali peluru daripada kain, bersilang dari bahu kiri ke pinggang kanan, dengan lima kantung kecil di hadapan."""
    pokok = jala.bvh(baju)
    c, e1, e2 = Vector((0.012, -0.012, 1.215)), Vector((0.52, 0.0, 0.85)).normalized(), Vector((0, -1, 0))
    laluan = []
    for i in range(72):
        a = TAU * i / 72
        d = e1 * math.cos(a) + e2 * math.sin(a)
        kena, _, _, _ = pokok.ray_cast(c, d)
        laluan.append(kena if kena else c + d * 0.15)
    o, t, g, n = reben('tali_dada', pokok, laluan, 0.042, tutup=True, nu=60)
    bah = [o]
    for i in (9, 13, 17, 21, 25):
        kanan, luar = Vector(g[i]), Vector(n[i])
        atas = luar.cross(kanan).normalized()
        p = Vector(t[i]) + luar * 0.0125
        bah.append(kotak('kantung', p, kanan, atas, luar, (0.052, 0.074, 0.022), 0.006, S.KANVAS, segmen=1))
        bah.append(kotak('penutup', p + luar * 0.002 - atas * -0.0165, kanan, atas, luar, (0.055, 0.044, 0.024), 0.005, S.KANVAS, segmen=1))
    for x in bah:
        jala.pindah_berat(baju, x)
    return jala.gabung('tali_dada', bah)


def beg(baju):
    """Beg kain kecil di belakang dengan dua tali bahu."""
    pokok = jala.bvh(baju)
    kena, _, _, _ = pokok.ray_cast(Vector((0, 0.6, 1.20)), Vector((0, -1, 0)))
    y = kena.y
    kanan, atas, luar = Vector((1, 0, 0)), Vector((0, 0.08, 1)).normalized(), Vector((0, 1, -0.08)).normalized()
    pusat = Vector((0, y + 0.052, 1.185))
    bah = [kotak('beg', pusat, kanan, atas, luar, (0.265, 0.300, 0.105), 0.030, S.KANVAS, 0.6, 3), kotak('penutup', pusat + atas * 0.072 + luar * 0.004, kanan, atas, luar, (0.278, 0.165, 0.112), 0.026, S.KANVAS, 0.6, 3)]
    for x in (-0.070, 0.070):
        bah.append(kotak('pengikat', pusat + kanan * x + luar * 0.0565 - atas * 0.030, kanan, atas, luar, (0.020, 0.115, 0.006), 0.0015, S.TALI_KAIN, segmen=1))
    # goncang sedikit supaya kain beg tidak rata seperti kotak kadbod
    from mathutils import noise
    for x in bah[:2]:
        for v in x.data.vertices:
            v.co += Vector((noise.noise(v.co * 9), noise.noise(v.co * 9 + Vector((4, 0, 0))), noise.noise(v.co * 9 + Vector((0, 7, 0))))) * 0.007
    for s in (1, -1):
        laluan = [(0.075 * s, y + 0.02, 1.330), (0.080 * s, 0.060, 1.372), (0.088 * s, 0.010, 1.392), (0.094 * s, -0.050, 1.360), (0.102 * s, -0.105, 1.290), (0.112 * s, -0.125, 1.220), (0.130 * s, -0.105, 1.165),
                  (0.150 * s, -0.050, 1.125), (0.153 * s, 0.010, 1.095), (0.135 * s, 0.070, 1.075), (0.105 * s, y + 0.01, 1.065)]
        bah.append(reben('tali_beg', pokok, laluan, 0.034, nu=26)[0])
    for x in bah[4:]:
        jala.pindah_berat(baju, x)
    for x in bah[:4]:
        jala.tetap_berat(x, [{'spine_03': 0.65, 'spine_02': 0.35}] * len(x.data.vertices))
    return jala.gabung('beg', bah)


def pangkat(baju, uk, bilangan):
    """Jalur pangkat berbentuk V di luar kedua-dua lengan baju, hujungnya ke bawah: tiga untuk sarjan, dua untuk koperal."""
    pokok, bah = jala.bvh(baju), []
    for s in (1, -1):
        p, u = uk.lengan(0.27, s)
        luar = Vector((-u.z * s, 0, abs(u.x))).normalized()
        for i in range(bilangan):
            for sisi in (1, -1):
                def titik(a, b, i=i, sisi=sisi):
                    return p + u * (0.026 * (1 - a) + 0.0185 * i + 0.0115 * b) + Vector((0, sisi * (0.0002 + 0.034 * a), 0)) + luar * 0.12
                bah.append(B.tampalan('jalur', pokok, titik, -luar, 4, 3, 0.043, 0.0115, 0.0026, S.PANGKAT))
    for x in bah:
        jala.hadap_luar(x, pokok)
        jala.pindah_berat(baju, x)
    return jala.gabung(f'pangkat_{bilangan}', bah)


# ---------- kumpulan ----------
def polis(o, uk, wajah):
    """Seragam konstabel yang sudah diluluskan, dikurangkan sedikit supaya muat dalam had, dengan tanda pangkat."""
    nama = ('baju', 'baju_tinggi', 'seluar', 'seluar_tinggi', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but')
    with bpy.data.libraries.load(str(badan.KERJA / 'seragam.blend')) as (dari, ke):
        ke.objects = list(nama)
    for x in ke.objects:
        bpy.context.scene.collection.objects.link(x)
        x.modifiers.clear()
        x.parent = None
        x.data.materials.clear()
    for n, r in (('baju', 0.64), ('seluar', 0.66), ('but', 0.70), ('stoking', 0.60)):
        tekstur.ringkas(o[n], r)
    kemas_pinggang(o['baju'], o['tali_pinggang'])
    pangkat(o['baju'], uk, 3)
    pangkat(o['baju'], uk, 2)
    T = Topi([o['kulit_' + n] for n in wajah])
    kaku(T.jala())
    kaku(T.lencana())
    return T


def seluar_siap(nama, langgar, uk, z_hem, jejari, kelim=True, belah=False, **lain):
    tinggi, rendah = S.seluar(nama, langgar, uk, z_hem, jejari, **lain)
    if not tinggi.vertex_groups:
        jala.pindah_berat(langgar, tinggi, licin=10)
    bah = []
    if belah:
        pokok = jala.bvh(rendah)
        z1 = uk.pinggang + 0.026 * uk.k
        bah.append(B.tampalan('belah', pokok, lambda u, v: (-0.004 + 0.034 * u, -1, z1 - 0.17 * uk.k + 0.17 * uk.k * v), Vector((0, 1, 0)), 4, 10, 0.034, 0.17 * uk.k, 0.0022, B.BELAH))
    return tinggi, siapkan(nama, tinggi, rendah, uk, bah, (lambda c: c.z < z_hem + 0.05) if kelim else None)


def baju_melayu(nama, langgar, rangka, uk, z_bawah, lengan, benih, dalam=None, **lain):
    """Baju Melayu teluk belanga: leher bulat tanpa kolar, belah pendek dengan satu butang."""
    k = uk.k
    tinggi, rendah = S.baju(nama, langgar, rangka, uk, z_bawah, lengan, leher=(1.20, 1.32, 2.0), benih=benih, dalam=dalam, **lain)
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    z = L.titik(0)[0].z
    bah = [S.bis(L, 0.014, k), S.belah(pokok, uk, z - 0.115 * k, z - 0.006 * k, 0.024 * k, nv=8)]
    semua = jala.bvh(rendah, *bah)
    bah += [S.butang(semua, 0, z - 0.012 * k), S.butang(semua, 0, z - 0.062 * k)]
    return tinggi, siapkan(nama, tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.17 * k or abs(c.x) > uk.bahu.x * 1.1)


def kemas_pinggang(baju, tali):
    """Baju dipotong tepat di tepi atas tali pinggang dan kain di bawahnya diselit ke dalam, supaya garis pinggang bersih."""
    z1, z0 = B.Z_PINGGANG + 0.0256, B.Z_PINGGANG - 0.026
    pokok = jala.bvh(tali)
    c = np.array([v.co for v in tali.data.vertices])
    cy = (c[:, 1].min() + c[:, 1].max()) / 2
    b = jala.baca(baju)
    dekat = [f for f in b.faces if all(abs(v.co.x) < 0.24 for v in f.verts) and min(v.co.z for v in f.verts) < z1 < max(v.co.z for v in f.verts)]
    bmesh.ops.bisect_plane(b, geom=list({*dekat, *(e for f in dekat for e in f.edges), *(v for f in dekat for v in f.verts)}), dist=0.0004, plane_co=(0, 0, z1), plane_no=(0, 0, 1))
    n = 0
    for v in b.verts:
        if abs(v.co.x) < 0.24 and z0 - 0.02 < v.co.z < z1 - 0.0006:
            arah = Vector((v.co.x, v.co.y - cy, 0))
            t, _, _, jauh = pokok.ray_cast(Vector((0, cy, min(max(v.co.z, z0 + 0.004), z1 - 0.004))), arah.normalized())
            if t and arah.length > jauh - 0.0065:
                v.co.xy = Vector((0, cy)) + arah.xy.normalized() * (jauh - 0.0065)
                n += 1
    b.to_mesh(baju.data)
    b.free()
    print('kemas pinggang', baju.name, n, 'bucu diselit')


def tambahan(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    pokok = jala.bvh(langgar)
    st, sr = S.seluar('seluar_panjang', langgar, uk, 0.088, [(0, 0.10), (0.45, 0.098), (0.75, 0.094), (1, 0.100)], segi=1700, kembang=0.004, lenturan=6, hem=0.95)
    jala.pindah_berat(langgar, st, licin=10)
    langgar.modifiers.new('rangka', 'ARMATURE').object = rangka
    bt, br = pakaian.baju(langgar, rangka, [langgar], pokok, segi=3600)
    langgar.modifiers.clear()
    bah = B.baju(br, bt, sr, langgar, tali_bahu=False, nisbah=0.74)
    for x in bah:
        jala.hadap_luar(x, pokok)
    jala.pindah_berat(langgar, br, licin=10)
    for x in bah:
        jala.pindah_berat(br, x)
    jala.gabung('baju', [br, *bah])
    pk = jala.bvh(sr)
    belah = B.tampalan('belah', pk, lambda u, v: (-0.004 + 0.034 * u, -1, 0.842 + 0.18 * v), Vector((0, 1, 0)), 4, 10, 0.034, 0.18, 0.0022, B.BELAH)
    siapkan('seluar_panjang', st, sr, uk, [belah], lambda c: c.z < 0.2)
    tali = B.tali_pinggang(B.Lilitan(sr, B.Z_PINGGANG))
    kasut = [x for s in (1, -1) for x in B.but(langgar, s, nisbah=0.40)]
    for nama, bahagian in (('tali_pinggang', tali), ('but', kasut)):
        for x in bahagian:
            jala.hadap_luar(x, pokok)
        jala.pindah_berat(langgar, jala.gabung(nama, bahagian), licin=2)
    kemas_pinggang(o['baju'], o['tali_pinggang'])
    T = Topi([o['kulit_' + n] for n in wajah])
    beret(T)
    return T


def penyerang(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    pokok = jala.bvh(langgar)
    # set pertama: baju dan seluar khaki yang lusuh, hujung seluar di dalam pembalut kaki
    st, sr = S.seluar('seluar', langgar, uk, 0.335, [(0, 0.10), (0.45, 0.108), (0.62, 0.100), (0.75, 0.075), (1, 0.06)], segi=1200, kembang=0.02, lenturan=2.5, masuk=True)
    jala.pindah_berat(langgar, st, licin=10)
    langgar.modifiers.new('rangka', 'ARMATURE').object = rangka
    bt, br = pakaian.baju(langgar, rangka, [langgar], pokok, kembang=0.045, lenturan=2.2, lengan=uk.lengan(1.55), segi=3400)
    langgar.modifiers.clear()
    bah = B.baju(br, bt, sr, langgar, tali_bahu=False, nisbah=0.72)
    for x in bah:
        jala.hadap_luar(x, pokok)
    jala.pindah_berat(langgar, br, licin=10)
    for x in bah:
        jala.pindah_berat(br, x)
    baju = jala.gabung('baju', [br, *bah])
    luar = jala.bvh(langgar, sr)
    siapkan('seluar', st, sr, uk)
    lilit = [B.pembalut(luar, s, atas=0.392, bawah=0.100, langkah=0.032, tebal=(0.0046, 0.0052)) for s in (1, -1)]
    kasut = [x for s in (1, -1) for x in B.but(langgar, s, 0.118, S.KANVAS, S.GETAH, 0.24, tumit=0)]
    tali = B.tali_pinggang(B.Lilitan(o['seluar'], B.Z_PINGGANG))
    for x in tali[1:]:
        bpy.data.objects.remove(x)
    jala.tanda_panel(tali[0], S.TALI_KAIN)      # tali kain biasa, sebahagian daripada seluar
    for x in lilit:
        tekstur.ringkas(x, 0.58)
    for nama, bahagian in (('pembalut', lilit), ('kasut_kanvas', kasut), ('tali', tali[:1])):
        for x in bahagian:
            jala.hadap_luar(x, pokok)
        jala.pindah_berat(langgar, jala.gabung(nama, bahagian), licin=2)
    kemas_pinggang(baju, o['tali'])
    jala.gabung('seluar', [o['seluar'], o['tali']])
    tali_dada(baju)
    beg(baju)
    T = Topi([o['kulit_' + n] for n in wajah])
    topi_bintang(T)
    ikat_kepala(T, [o['rambut_' + n] for n in wajah])
    return T


def penyerang_kampung(o, uk, wajah):
    """Set kedua: pakaian kampung biasa."""
    langgar, rangka = o['langgar'], o['rangka']
    seluar_siap('seluar_kampung', langgar, uk, 0.088, [(0, 0.10), (0.45, 0.108), (0.75, 0.102), (1, 0.104)], segi=1600, lenturan=2.4, benih=21, kembang=0.008, hem=0.8)
    baju_melayu('baju_kampung', langgar, rangka, uk, 0.800, 1.30, 17, o['seluar_kampung'], segi=2300, ruang=(0.012, 0.026), lenturan=1.6)
    S.buang_atas([o['seluar_kampung'], o['seluar_kampung_tinggi']], 0.900)


def kampung(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    z = 0.735
    seluar_siap('seluar', langgar, uk, 0.110, [(0, 0.10), (0.45, 0.110), (0.75, 0.106), (1, 0.110)], segi=1600, lenturan=2.4, benih=27, kembang=0.008, hem=0.8)
    tinggi, rendah = S.sarung('sarung', langgar, rangka, uk, uk.pinggang + 0.01, 0.120, ruang=(0.010, 0.034), lelaki=True, benih=9)
    sarung_siap(tinggi, rendah, uk, 0.120)
    baju_melayu('baju_melayu', langgar, rangka, uk, z, 1.55, 23, o['sarung'], segi=2600, ruang=(0.012, 0.030), lenturan=1.6)
    S.buang_atas([o[n + t] for n in ('seluar', 'sarung') for t in ('', '_tinggi')], z + 0.10)
    T = Topi([o['kulit_' + n] for n in wajah])
    kaku(T.jala())
    return T


def sarung_siap(tinggi, rendah, uk, z_hem):
    nama = rendah.name
    for x in S.lapik(rendah, uk, z_hem + 0.030):
        jala.gabung(nama, [bpy.data.objects[nama], x])
    jala.tanda_panel(tinggi, B.KAIN)


def sarung_batik(nama, langgar, rangka, uk, benih, sudut):
    tinggi, rendah = S.sarung(nama, langgar, rangka, uk, uk.pinggang + 0.012, 0.100, benih=benih, sudut=sudut)
    sarung_siap(tinggi, rendah, uk, 0.100)


def wanita(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    k = uk.k
    sarung_batik('sarung', langgar, rangka, uk, 5, 0.60)
    # baju kurung: labuh ke lutut, longgar, leher bulat dengan belah pendek
    z = uk.lutut.z + 0.03
    tinggi, rendah = S.baju('baju_kurung', langgar, rangka, uk, z, 1.78, leher=(1.22, 1.34, 2.0), dalam=o['sarung'], segi=2500, ruang=(0.010, 0.034), ruang_lengan=(0.010, 0.022), kembang_bawah=0.06, lenturan=1.4, kembang=0.03, benih=31)
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    zl = L.titik(0)[0].z
    bah = [S.bis(L, 0.012, k), S.belah(pokok, uk, zl - 0.10, zl - 0.005, 0.020, nv=8)]
    semua = jala.bvh(rendah, *bah)
    bah.append(S.butang(semua, 0, zl - 0.010))
    siapkan('baju_kurung', tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.15 or abs(c.x) > uk.bahu.x * 1.1)
    for x in S.lapik(rendah, uk, z + 0.030):
        jala.gabung('baju_kurung', [bpy.data.objects['baju_kurung'], x])
    S.buang_atas([o['sarung'], o['sarung_tinggi']], z + 0.11)


def wanita_kebaya(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    k = uk.k
    sarung_batik('sarung_b', langgar, rangka, uk, 12, -0.10)
    # kebaya: labuh ke pinggul, dirapatkan sedikit di pinggang, bertindih di hadapan dan disemat dengan tiga kerongsang
    z = uk.pinggul.z - 0.045
    tinggi, rendah = S.baju('kebaya', langgar, rangka, uk, z, 1.80, leher=(1.24, 1.62, 1.35), dalam=o['sarung_b'], segi=2500, ruang=(0.010, 0.018), ruang_lengan=(0.011, 0.017), pinggang=0.6, kembang_bawah=0.10, rapat=True, lenturan=1.6, benih=37)
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    zl = L.titik(0)[0].z
    bah = [S.bis(L, 0.026, k), S.belah(pokok, uk, z + 0.004, zl - 0.004, 0.042, x=0.006, nv=24, timbul=0.0030)]
    semua = jala.bvh(rendah, *bah)
    for i, zz in enumerate((zl - 0.030, zl - 0.095, zl - 0.160)):
        b = S.butang(semua, 0.004, zz, 0.0085 if i == 0 else 0.0070)
        jala.tanda_panel(b, B.LOGAM)
        bah.append(b)
    siapkan('kebaya', tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.15 or abs(c.x) > uk.bahu.x * 1.1)
    S.buang_atas([o['sarung_b'], o['sarung_b_tinggi']], z + 0.09)
    return None


def budak_l(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    k = uk.k
    _, r = seluar_siap('seluar_pendek', langgar, uk, 0.335, [(0, 0.115), (0.30, 0.118), (0.50, 0.122), (1, 0.12)], segi=1500, kembang=0, lenturan=4, benih=43, hem=0.95)
    for x in S.lapik(r, uk, 0.335 + 0.030, (1, -1)):
        jala.gabung('seluar_pendek', [bpy.data.objects['seluar_pendek'], x])
    z0 = uk.pinggul.z - 0.012
    tinggi, rendah = S.baju('baju', langgar, rangka, uk, uk.pinggul.z - 0.015, 0.78, leher=(1.18, 1.06, 2.0), segi=2300, ruang=(0.012, 0.030), ruang_lengan=(0.014, 0.034), lenturan=1.8, benih=41, dalam=o['seluar_pendek'])
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    zl = L.titik(0)[0].z
    bah = [S.kolar_rebah(L, 0.036, k), S.belah(pokok, uk, z0, zl - 0.003, 0.022, nv=20)]
    semua = jala.bvh(rendah, *bah[1:])
    bah += [S.butang(semua, 0, zl - 0.018 - (zl - z0 - 0.05) * i / 4, 0.0045) for i in range(5)]
    siapkan('baju', tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.17 * k or abs(c.x) > uk.bahu.x * 1.1)
    S.buang_atas([o['seluar_pendek'], o['seluar_pendek_tinggi']], uk.pinggul.z + 0.055)


def budak_p(o, uk, wajah):
    langgar, rangka = o['langgar'], o['rangka']
    k = uk.k
    tinggi, rendah = S.baju('gaun', langgar, rangka, uk, 0.200, 0.76, leher=(1.20, 1.18, 2.0), segi=2600, ruang=(0.010, 0.016), ruang_lengan=(0.016, 0.030), pinggang=0.55, kembang_bawah=0.30, kembang=0.05, lenturan=1.2, benih=47)
    L = S.Gelung(rendah, uk)
    bah = [S.kolar_rebah(L, 0.040, k, bulat=True)]
    siapkan('gaun', tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.17 * k or abs(c.x) > uk.bahu.x * 1.1)
    for x in S.lapik(rendah, uk, 0.200 + 0.030):
        jala.gabung('gaun', [bpy.data.objects['gaun'], x])


def selendang(o, uk, wajah):
    """Selendang longgar yang disangkut di kepala dan jatuh ke bahu. Dibiarkan mendap di atas semua kepala dan kedua-dua baju, jadi sesuai untuk setiap wanita."""
    k = uk.k
    kepala = [o[b + n] for n in wajah for b in ('kulit_', 'rambut_')]
    pokok = jala.bvh(*kepala)
    depan = min(v.co.y for x in kepala for v in x.data.vertices if v.co.z > uk.leher.z + 0.17 * k and abs(v.co.x) < 0.02)
    puncak = max(v.co.z for x in kepala for v in x.data.vertices)
    y0, nu, nv = depan + 0.030 * k, 72, 48
    lebar, panjang = 1.04 * k, 0.74 * k

    def f(u, v):        # bermula sebagai kain yang sudah melengkung di atas kepala, bukan helaian rata
        s, t = (u - 0.5) * lebar, v * panjang * (1 - 0.52 * abs(2 * u - 1) ** 1.6)     # sudutnya dibulatkan supaya jatuh sekata di belakang
        r = 0.105 * k
        a = min(abs(s) / r, 1.25)
        baki = max(abs(s) - 1.25 * r, 0)
        x = (r * math.sin(a) + baki * 0.74) * (1 if s > 0 else -1)
        z = puncak + 0.022 * k - r * (1 - math.cos(a)) - baki * 0.67
        q = min(t / (0.20 * k), 1.0)
        lebih = max(t - 0.20 * k, 0)
        return Vector((x, y0 + 0.17 * k * q + lebih * 0.34, z - 0.012 * k * q - lebih * 0.94))
    bucu, muka = jala.grid(f, nu, nv)
    tinggi = jala.objek('selendang_tinggi', (bucu, muka))
    co = np.array(bucu)
    pin = np.array([(1 - min(abs(u - 0.5) * lebar / (0.050 * k), 1)) * (1 if v * panjang < 0.10 * k else 0) for u in np.linspace(0, 1, nu + 1) for v in np.linspace(0, 1, nv + 1)])
    sasaran = co.copy()
    for i in np.nonzero(pin)[0]:
        t, n, _, _ = pokok.ray_cast(Vector((co[i, 0], co[i, 1], puncak + 0.2)), Vector((0, 0, -1)))
        if t:
            sasaran[i, 2] = t.z + 0.006
    jala.kain(tinggi, [*kepala, o['baju_kurung'], o['kebaya'], o['langgar']], pin * 0.9, 70, lenturan=0.35, tegang=14, jisim=0.20, sasaran=sasaran, jarak=0.004)
    jala.lembut_objek(tinggi, 1)
    rendah = jala.grid_objek('selendang', lambda u, v: tinggi.data.vertices[round(u * nu) * (nv + 1) + round(v * nv)].co.copy(), nu // 2, nv // 2, lebar, panjang, panel=B.KAIN)
    # berat: di atas kepala ikut kepala, di bahu ikut baju, dan bercampur di tepi leher
    ikut = o['baju_kurung']
    for x in (tinggi, rendah):
        jala.pindah_berat(ikut, x, licin=6)
        w = S.baca_berat(x)
        for i, v in enumerate(x.data.vertices):
            t = S.halus(v.co.z, uk.leher.z - 0.03 * k, uk.leher.z + 0.09 * k)
            w[i] = {n: w[i].get(n, 0) * (1 - t) + (t if n == 'head' else 0) for n in set(w[i]) | {'head'}}
        jala.tetap_berat(x, w)
    for x in (*kepala, o['baju_kurung'], o['kebaya'], o['langgar']):
        x.modifiers.clear()
    print('selendang dari', co[:, 2].min().round(3), 'ke', min(v.co.z for v in rendah.data.vertices))


SELEPAS = {'wanita': selendang}     # perlu semua set lain siap dahulu

# setiap fungsi ialah satu set pakaian yang boleh dijahit serentak dalam proses berasingan (lihat orang.py)
KUMPULAN = {'polis': [polis], 'tambahan': [tambahan], 'penyerang': [penyerang, penyerang_kampung], 'kampung': [kampung], 'wanita': [wanita, wanita_kebaya], 'budak_l': [budak_l], 'budak_p': [budak_p]}
import almari_kempen  # noqa: E402  (memakai fungsi di atas)

KUMPULAN.update(almari_kempen.KUMPULAN)
TIDAK = ('langgar', 'kulit_', 'mata_', 'kening_', 'rambut_', 'janggut_')


def bahagian():
    """Semua bahagian pakaian siap dalam fail yang terbuka."""
    return sorted(o.name for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(TIDAK) and not o.name.endswith('_tinggi'))


def jahit(k, wajah, i=0):
    """Jahit set ke-i. Set pertama juga menyiapkan topi dan rambut."""
    o = bpy.data.objects
    uk = S.Ukuran(o['rangka'])
    T = KUMPULAN[k][i](o, uk, wajah)
    if T:
        for n in wajah:
            pisah_rambut(n, T, o['kulit_' + n])
    for n in wajah:
        if 'janggut_' + n in o:
            jala.gabung('rambut_' + n, [o['rambut_' + n], o['janggut_' + n]])
    licinkan()
    if i == 0:      # tangan dan kaki; leher dibiarkan supaya sambungannya dengan kepala tepat
        sasar = {'polis': 3900}.get(k, 4300)
        had = uk.leher.z - 0.16 * uk.k
        tekstur.ringkas(o['kulit_badan'], sasar / sum(len(f.vertices) - 2 for f in o['kulit_badan'].data.polygons), lambda c: c.z < had or abs(c.x) > 0.13 * uk.k)
        for f in o['kulit_badan'].data.polygons:
            f.use_smooth = True


def licinkan():
    o = bpy.data.objects
    for n in bahagian():
        for f in o[n].data.polygons:
            f.use_smooth = True
        if n in ('but', 'kasut_kanvas', 'tali_pinggang', 'songkok', 'topi_bintang', 'tali_dada', 'beg', 'kantung_peluru') + almari_kempen.KERAS:
            o[n].data.set_sharp_from_angle(angle=0.95)


def kira():
    o = bpy.data.objects
    print('segi tiga', {n: sum(len(f.vertices) - 2 for f in o[n].data.polygons) for n in bahagian() + ['kulit_badan']})
