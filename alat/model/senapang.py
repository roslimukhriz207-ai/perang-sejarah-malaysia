"""Kerja bersama untuk Sten dan Bren: susun UV, bakar bayang sentuhan, lukis logam dan kayu, buat versi jauh dan eksport.

Bentuk setiap senapang ada dalam sten.py dan bren.py. Kerangka sama seperti raifel.py: asalan pada picu, paksi laras B0 di atasnya,
muncung ke +Y dan atas ke +Z. Setiap senapang ialah satu fail dengan satu bahan, jadi jenis lain boleh menggantikannya.
"""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Matrix, Vector
from scipy import ndimage
from scipy.spatial import cKDTree

import badan
import jala
import raifel
import tekstur as T

KERJA = badan.KERJA
B0 = raifel.B0
KAYU, BESI, KELULI, LUBANG = range(1, 5)        # keluli: bolt dan laras depan yang tidak bercat
V = Vector


def titik(yz, x=0.0):
    """Senarai (y, z dari paksi laras) kepada titik 3D."""
    return [(x, y, z + B0) for y, z in yz]


def bengkok(yz, jejari, n=4):
    """Garis lurus antara titik (y, z) dengan setiap selekoh dibulatkan, seperti paip yang dibengkokkan."""
    t = [V((0, y, z)) for y, z in yz]
    keluar = [t[0]]
    for i in range(1, len(t) - 1):
        a, b = t[i - 1] - t[i], t[i + 1] - t[i]
        r = min(jejari, a.length * 0.48, b.length * 0.48)
        p, q = t[i] + a.normalized() * r, t[i] + b.normalized() * r
        keluar += [p.lerp(t[i], k / n).lerp(t[i].lerp(q, k / n), k / n) for k in range(n + 1)]
    return [(p.y, p.z) for p in keluar + [t[-1]]]


def tolak(o, pemotong, panel):
    """Potong bentuk pemotong daripada o (kedua-duanya pejal), kemudian susun UV secara petak."""
    m = o.modifiers.new('tolak', 'BOOLEAN')
    m.operation, m.solver, m.object = 'DIFFERENCE', 'EXACT', pemotong
    bpy.context.view_layer.update()
    d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    nama = o.name
    for x in (o, pemotong):
        bpy.data.objects.remove(x)
    b = bmesh.new()
    b.from_mesh(d)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-5)
    for u in list(b.loops.layers.uv):
        b.loops.layers.uv.remove(u)
    for q in ('panel', 'putar'):
        for jenis in (b.faces.layers.int,):
            if q in jenis:
                jenis.remove(jenis[q])
    return raifel._petak_uv(jala.objek(nama, b), panel)


def silinder(nama, r, a, b, n=10):
    """Silinder pejal dari titik a ke titik b, untuk dijadikan pemotong."""
    a, b = V(a), V(b)
    return raifel.larik(nama, [(0, 0), (0, r), ((b - a).length, r), ((b - a).length, 0)], a, LUBANG, b - a, n)


def peringkat_bentuk(nama, objek, berat=None):
    for x in objek:
        x.data.uv_layers.active.name = 'UVMap'
        raifel.licin_objek(x)
    n = {x.name: sum(len(p.vertices) - 2 for p in x.data.polygons) for x in objek}
    print('segi tiga', sum(n.values()), n)
    skala = T.susun(objek, lambda x, muka: (berat or {}).get(x.name, 1.0), 0.003)
    bpy.context.scene['skala'] = skala
    print('piksel setiap mm (gambar 2048)', round(skala * 2048 / 1000, 2))
    T.bakar(nama + '-ao', objek, 1024, 'AO', sampel=40)
    KERJA.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / f'{nama}-bentuk.blend'))


def lukis(nama, objek, n, pegang, rusuk=None, besi='#1f2124', kayu='#553521'):
    """pegang: [(y, lebar, kuat)] tempat yang selalu disentuh tangan. rusuk: fungsi(kedudukan) -> 0..1 timbulan pada kelopak."""
    p = T.lukis(objek, n)
    senarai = [x.name for x in objek]
    pos, a, panel = p['kedudukan'], p['asal'], p['panel']
    ialah = lambda x: (p['objek'] == senarai.index(x)) if x in senarai else np.zeros((n, n), bool)
    satu = lambda x: x[..., None]
    b1, b2, b3 = T.bising(n, 0.05, 61)(pos), T.bising(n, 0.009, 62, 3)(pos), T.bising(n, 0.0022, 63, 2)(pos)
    ao = np.load(KERJA / f'{nama}-ao.npy')
    ao2 = np.clip(ndimage.zoom(ao[..., 0], n // ao.shape[0], order=1) if n != ao.shape[0] else ao[..., 0], 0, 1)
    d = np.ones((n, n), np.float32)
    for x in objek:
        m = ialah(x.name)
        t = raifel.titik_tepi(x, 40 if x.name == 'kayu' else 24)
        if len(t):
            d[m] = cKDTree(t).query(pos[m], workers=-1)[0]
    mm = d * 1000
    y = pos[..., 1]
    sentuh = np.clip(sum(k * np.exp(-((y - q) / w) ** 2) for q, w, k in pegang), 0, 1)
    warna, xy, kasar, logam = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 2), np.float32), np.ones((n, n), np.float32), np.zeros((n, n), np.float32)

    def cat(m, w, r, met=0.0, h=None, kuat=0.6):
        warna[m] = np.broadcast_to(w, (n, n, 3))[m]
        kasar[m] = np.broadcast_to(r, (n, n))[m]
        logam[m] = np.broadcast_to(met, (n, n))[m]
        if h is not None:
            xy[m] = T.normal_drpd_tinggi(h * m, kuat)[m]
    # kayu walnut bersalut minyak, gelap di tepi logam dan cerah di tepi yang haus
    m = panel == KAYU
    if m.any():
        ira = T.ambil(T.baca_gambar(T.PH / 'natural_walnut_veneer_diff.jpg'), a[..., 1] / 0.50, a[..., 0] / 0.36, ulang=True) @ T.LUM
        ira = ira / float(ira[m].mean())
        logam_ = np.array([v.co for v in objek[senarai.index('besi')].data.vertices])
        dekat = np.zeros((n, n), np.float32)
        dekat[m] = np.exp(-(cKDTree(logam_).query(pos[m], workers=-1)[0] / 0.008) ** 2)
        liang = np.clip(T.bising(n, 0.0011, 64, 2)(pos * np.array([1, 0.08, 1])) - 0.55, 0, 1)
        lekuk = np.clip(T.bising(n, 0.014, 65, 2)(pos) - 1.0, 0, 1)
        haus = np.exp(-(mm / 1.5) ** 2) * np.clip(0.6 + 0.4 * b2, 0, 1)
        w = T.heks(kayu) * satu(0.25 + 0.75 * np.clip(ira, 0.35, 1.5) ** 1.2) * satu(1 + 0.18 * b1 + 0.08 * b2 + 0.04 * b3)
        w = w * (1 + satu(haus) * np.array([0.55, 0.50, 0.45])) * satu(1 - np.clip(0.55 * dekat * (0.8 + 0.3 * b2) + 0.35 * liang + 0.15 * lekuk, 0, 0.85))
        cat(m, w * satu(0.45 + 0.55 * ao2), np.clip(0.55 + 0.07 * b1 + 0.12 * liang, 0.3, 0.9), 0, -1.6 * liang - 2.2 * lekuk + 0.12 * b3, 0.45)
    # besi bercat gelap: tepi dan tempat yang dipegang haus sehingga nampak keluli; debu dan sedikit karat di celah
    m = panel == BESI
    haus = np.exp(-(mm / 0.65) ** 2) * np.clip(0.26 + 0.75 * b2 + 0.45 * b1, 0, 1)
    calar = np.clip(T.bising(n, 0.0009, 66, 2)(pos * np.array([1, 0.06, 1])) - 1.10, 0, 1) * np.clip(0.4 + b1, 0, 1)
    pudar = sentuh * np.clip(0.30 + 0.45 * b2 + 0.25 * b1, 0, 0.6)
    terang = np.clip(haus * 0.85 + calar * 0.5 + pudar * 0.55 + ialah('picu') * 0.30, 0, 1)
    celah = np.clip(1.15 - 1.4 * ao2 + 0.12 * b2, 0, 1) * 0.35
    karat = np.clip(T.bising(n, 0.006, 67, 3)(pos) - 1.05, 0, 1) * np.clip(1.3 - ao2, 0, 1) * 0.8
    timbul = (rusuk(pos) if rusuk else np.zeros((n, n), np.float32)) * ialah('kelopak')
    w = T.heks(besi) * satu(1 + 0.12 * b1 + 0.10 * b2) * satu(1 - terang) + T.heks('#7d7c78') * satu(terang * (1 + 0.10 * b3))
    w = w * (1 - satu(celah)) + T.heks('#5a4636') * satu(celah) * 0.6
    w = w * (1 - satu(karat)) + T.heks('#57331c') * satu(karat)
    cat(m, w, np.clip(0.50 + 0.07 * b2 - 0.15 * terang + 0.25 * celah + 0.3 * karat, 0.25, 0.95), np.clip(0.45 + 0.5 * terang - 0.4 * celah - 0.5 * karat, 0, 1), 0.22 * b3 + 0.18 * b2 + 5.0 * timbul - 0.8 * calar, 0.45)
    # keluli tidak bercat: kelabu, digosok sepanjang laras
    m = panel == KELULI
    gosok = T.bising(n, 0.0007, 68, 2)(pos * np.array([1, 0.05, 1]))
    w = T.heks('#7b7a76') * satu(1 + 0.10 * b1 + 0.07 * b2 + 0.05 * gosok) * satu(0.5 + 0.5 * ao2)
    cat(m, w, np.clip(0.42 + 0.06 * b2 + 0.04 * gosok, 0.25, 0.8), 0.92, 0.30 * gosok + 0.15 * b2, 0.35)
    cat(panel == LUBANG, np.array([0.004] * 3), 1.0)
    T.siap(nama, p, warna, xy, kasar, logam, np.clip(0.25 + 0.75 * ao, 0, 1), T.heks('#1c1d1f'))


def peringkat_cat(nama, bahagian, asal, kosong, n, pegang, **pilihan):
    """asal: titik putaran atau gelongsor setiap bahagian. kosong: nod tanpa jala."""
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / f'{nama}-bentuk.blend'))
    objek = [bpy.data.objects[x] for x in bahagian]
    lukis(nama, objek, n, pegang, **pilihan)
    m = T.bahan(nama, T.GAMBAR / f'{nama}-warna.png', orm=T.GAMBAR / f'{nama}-orm.png', normal=T.GAMBAR / f'{nama}-normal.png')
    m.use_backface_culling = True
    for x in objek:
        x.data.materials.clear()
        x.data.materials.append(m)
        for u in [u.name for u in x.data.uv_layers if u.name != 'UVMap']:
            x.data.uv_layers.remove(x.data.uv_layers[u])
        for q in ('panel', 'putar'):
            if q in x.data.attributes:
                x.data.attributes.remove(x.data.attributes[q])
        if x.name in asal:
            x.data.transform(Matrix.Translation(-V(asal[x.name])))
            x.location = asal[x.name]
    for k, t in kosong.items():
        e = bpy.data.objects.new(k, None)
        e.location, e.empty_display_size = t, 0.01
        bpy.context.scene.collection.objects.link(e)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / f'{nama}.blend'))


def peringkat_jauh(nama, bahagian, kosong, segi):
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / f'{nama}.blend'))
    raifel.versi_jauh(nama + '_jauh', segi, 800)
    for x in bpy.data.objects:
        x.select_set(x.name in bahagian or x.name in kosong or x.name == nama + '_jauh')
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / f'{nama}.glb'), export_format='GLB', use_selection=True, export_animations=False, export_tangents=False)


def jalan(argv, peringkat):
    for x in argv or peringkat:
        peringkat[x]()
        print('peringkat siap:', x)
